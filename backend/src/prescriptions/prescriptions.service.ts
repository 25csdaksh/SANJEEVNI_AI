import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { UpdatePrescriptionDto } from './dto/update-prescription.dto';
import { PrescriptionQueryDto } from './dto/prescription-query.dto';
import { CancelPrescriptionDto } from './dto/cancel-prescription.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import { PrescriptionStatus, Prisma } from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';

@Injectable()
export class PrescriptionsService {
  private readonly logger = new Logger(PrescriptionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  async create(dto: CreatePrescriptionDto, currentUser: any) {
    // 1. Fetch & validate Medical Record integrity
    const medicalRecord = await this.prisma.medicalRecord.findUnique({
      where: { id: dto.medicalRecordId },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        appointment: true,
      },
    });

    if (!medicalRecord) {
      throw new NotFoundException(`Medical record '${dto.medicalRecordId}' not found`);
    }

    if (medicalRecord.patientId !== dto.patientId) {
      throw new BadRequestException('Patient ID mismatch between Medical Record and Prescription DTO');
    }

    if (medicalRecord.doctorId !== dto.doctorId) {
      throw new BadRequestException('Doctor ID mismatch between Medical Record and Prescription DTO');
    }

    if (medicalRecord.appointmentId !== dto.appointmentId) {
      throw new BadRequestException('Appointment ID mismatch between Medical Record and Prescription DTO');
    }

    // 2. Doctor Authorization Check
    if (currentUser.role === RoleType.DOCTOR && medicalRecord.doctor.userId !== currentUser.id) {
      throw new ForbiddenException('Access denied: You are not the assigned doctor for this medical record');
    }

    // 3. Duplicate Prescription Check
    const existingPrescription = await this.prisma.prescription.findUnique({
      where: { medicalRecordId: dto.medicalRecordId },
    });

    if (existingPrescription) {
      throw new ConflictException(
        `A prescription already exists for Medical Record '${medicalRecord.recordNumber}'`,
      );
    }

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Prescription must contain at least one medicine item');
    }

    // 4. Create Prescription & Items in Prisma Transaction
    const prescription = await this.prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const prescriptionNumber = `RX-${year}-${randomNum}`;

      return tx.prescription.create({
        data: {
          prescriptionNumber,
          patientId: dto.patientId,
          doctorId: dto.doctorId,
          appointmentId: dto.appointmentId,
          medicalRecordId: dto.medicalRecordId,
          notes: dto.notes,
          status: PrescriptionStatus.ACTIVE,
          items: {
            create: dto.items.map((item) => ({
              medicineName: item.medicineName,
              genericName: item.genericName,
              dosage: item.dosage,
              frequency: item.frequency,
              duration: item.duration,
              route: item.route,
              quantity: item.quantity || 1,
              instructions: item.instructions,
            })),
          },
        },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } }, department: true } },
          items: true,
        },
      });
    });

    // 5. Queue background notification event
    try {
      await this.notificationQueue.add('sendWelcomeEmail', {
        type: 'PrescriptionCreated',
        prescriptionNumber: prescription.prescriptionNumber,
        email: prescription.patient.user.email,
      });
    } catch (e) {
      this.logger.warn(`Failed to queue notification: ${e.message}`);
    }

    return prescription;
  }

  async findAll(query: PrescriptionQueryDto, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.PrescriptionWhereInput = {};

    // Resource privacy enforcement
    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    } else if (currentUser.role === RoleType.DOCTOR) {
      where.doctor = { userId: currentUser.id };
    }

    if (query.patientId) where.patientId = query.patientId;
    if (query.doctorId) where.doctorId = query.doctorId;
    if (query.appointmentId) where.appointmentId = query.appointmentId;
    if (query.medicalRecordId) where.medicalRecordId = query.medicalRecordId;
    if (query.status) where.status = query.status;

    if (query.dateFrom || query.dateTo) {
      where.issuedAt = {};
      if (query.dateFrom) where.issuedAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.issuedAt.lte = new Date(query.dateTo);
    }

    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { prescriptionNumber: { contains: searchTerm, mode: 'insensitive' } },
        { notes: { contains: searchTerm, mode: 'insensitive' } },
        {
          items: {
            some: {
              OR: [
                { medicineName: { contains: searchTerm, mode: 'insensitive' } },
                { genericName: { contains: searchTerm, mode: 'insensitive' } },
              ],
            },
          },
        },
        {
          patient: {
            user: {
              OR: [
                { firstName: { contains: searchTerm, mode: 'insensitive' } },
                { lastName: { contains: searchTerm, mode: 'insensitive' } },
              ],
            },
          },
        },
      ];
    }

    const sortBy = query.sortBy || 'issuedAt';
    const sortOrder = query.sortOrder || 'desc';

    const [prescriptions, total] = await Promise.all([
      this.prisma.prescription.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } }, department: true } },
          items: true,
        },
      }),
      this.prisma.prescription.count({ where }),
    ]);

    return formatPaginatedResponse(prescriptions, total, page, limit);
  }

  async getPatientPrescriptions(patientId: string, query: PrescriptionQueryDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Patient record '${patientId}' not found`);
    }

    // Patient Privacy Check
    if (currentUser.role === RoleType.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's prescriptions");
    }

    query.patientId = patientId;
    return this.findAll(query, currentUser);
  }

  async findOne(id: string, currentUser: any) {
    const prescription = await this.prisma.prescription.findUnique({
      where: { id },
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
        doctor: { include: { user: { select: { firstName: true, lastName: true, email: true } }, department: true } },
        appointment: { select: { appointmentNumber: true, scheduledStart: true, type: true } },
        medicalRecord: { select: { recordNumber: true, chiefComplaint: true, diagnosisSummary: true } },
        items: true,
      },
    });

    if (!prescription) {
      throw new NotFoundException(`Prescription '${id}' not found`);
    }

    // Resource Privacy Check
    if (currentUser.role === RoleType.PATIENT && prescription.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's prescription");
    }

    if (currentUser.role === RoleType.DOCTOR && prescription.doctor.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another doctor's prescription");
    }

    return prescription;
  }

  async update(id: string, dto: UpdatePrescriptionDto, currentUser: any) {
    const prescription = await this.findOne(id, currentUser);

    if (currentUser.role === RoleType.PATIENT) {
      throw new ForbiddenException('Access denied: Patients cannot modify prescriptions');
    }

    if (currentUser.role === RoleType.DOCTOR && prescription.doctor.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot modify another doctor's prescription");
    }

    if (
      prescription.status === PrescriptionStatus.COMPLETED ||
      prescription.status === PrescriptionStatus.CANCELLED
    ) {
      throw new BadRequestException(`Cannot update prescription in '${prescription.status}' status`);
    }

    return this.prisma.$transaction(async (tx) => {
      // If new items provided, replace existing items
      if (dto.items && dto.items.length > 0) {
        await tx.prescriptionItem.deleteMany({
          where: { prescriptionId: id },
        });
      }

      return tx.prescription.update({
        where: { id },
        data: {
          notes: dto.notes,
          status: dto.status || prescription.status,
          ...(dto.items && dto.items.length > 0
            ? {
                items: {
                  create: dto.items.map((item) => ({
                    medicineName: item.medicineName,
                    genericName: item.genericName,
                    dosage: item.dosage,
                    frequency: item.frequency,
                    duration: item.duration,
                    route: item.route,
                    quantity: item.quantity || 1,
                    instructions: item.instructions,
                  })),
                },
              }
            : {}),
        },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
          items: true,
        },
      });
    });
  }

  async cancel(id: string, dto: CancelPrescriptionDto, currentUser: any) {
    const prescription = await this.findOne(id, currentUser);

    if (currentUser.role === RoleType.PATIENT) {
      throw new ForbiddenException('Access denied: Patients cannot cancel prescriptions');
    }

    if (currentUser.role === RoleType.DOCTOR && prescription.doctor.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot cancel another doctor's prescription");
    }

    if (prescription.status === PrescriptionStatus.COMPLETED) {
      throw new BadRequestException('Completed prescriptions cannot be cancelled');
    }

    if (prescription.status === PrescriptionStatus.CANCELLED) {
      throw new BadRequestException('Prescription is already cancelled');
    }

    return this.prisma.prescription.update({
      where: { id },
      data: {
        status: PrescriptionStatus.CANCELLED,
        cancellationReason: dto.cancellationReason,
      },
      include: { items: true },
    });
  }
}
