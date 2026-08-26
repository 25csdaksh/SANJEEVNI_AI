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
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';
import { UpdateMedicalRecordDto } from './dto/update-medical-record.dto';
import { MedicalRecordQueryDto } from './dto/medical-record-query.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import { AppointmentStatus, MedicalRecordStatus, Prisma } from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';

@Injectable()
export class MedicalRecordsService {
  private readonly logger = new Logger(MedicalRecordsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  async create(dto: CreateMedicalRecordDto, currentUser: any) {
    // 1. Fetch appointment details
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: dto.appointmentId },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
      },
    });

    if (!appointment) {
      throw new NotFoundException(`Appointment '${dto.appointmentId}' not found`);
    }

    if (
      appointment.status === AppointmentStatus.CANCELLED ||
      appointment.status === AppointmentStatus.NO_SHOW
    ) {
      throw new BadRequestException(
        `Cannot create consultation for an appointment in '${appointment.status}' status`,
      );
    }

    // 2. Doctor / Admin Authorization Check
    if (currentUser.role === RoleType.DOCTOR && appointment.doctor.userId !== currentUser.id) {
      throw new ForbiddenException(
        'Access denied: You are not the assigned doctor for this appointment',
      );
    }

    // 3. Prevent duplicate consultation records for the same appointment
    const existingRecord = await this.prisma.medicalRecord.findUnique({
      where: { appointmentId: dto.appointmentId },
    });

    if (existingRecord) {
      throw new ConflictException(
        `A medical record consultation already exists for Appointment '${appointment.appointmentNumber}'`,
      );
    }

    // 4. Transaction-safe record creation & appointment completion
    const medicalRecord = await this.prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const recordNumber = `MR-${year}-${randomNum}`;

      const record = await tx.medicalRecord.create({
        data: {
          recordNumber,
          patientId: appointment.patientId,
          doctorId: appointment.doctorId,
          appointmentId: appointment.id,
          chiefComplaint: dto.chiefComplaint,
          symptoms: dto.symptoms,
          clinicalNotes: dto.clinicalNotes,
          diagnosisSummary: dto.diagnosisSummary,
          treatmentNotes: dto.treatmentNotes,
          followUpNotes: dto.followUpNotes,
          status: MedicalRecordStatus.FINAL,
          temperature: dto.vitalSigns?.temperature,
          heartRate: dto.vitalSigns?.heartRate,
          respiratoryRate: dto.vitalSigns?.respiratoryRate,
          bloodPressureSystolic: dto.vitalSigns?.bloodPressureSystolic,
          bloodPressureDiastolic: dto.vitalSigns?.bloodPressureDiastolic,
          oxygenSaturation: dto.vitalSigns?.oxygenSaturation,
          weight: dto.vitalSigns?.weight,
          height: dto.vitalSigns?.height,
        },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } }, department: true } },
          appointment: { select: { appointmentNumber: true, scheduledStart: true, type: true } },
        },
      });

      // Mark appointment status as COMPLETED
      await tx.appointment.update({
        where: { id: appointment.id },
        data: { status: AppointmentStatus.COMPLETED },
      });

      return record;
    });

    // 5. Queue background notification event
    try {
      await this.notificationQueue.add('sendWelcomeEmail', {
        type: 'MedicalRecordCreated',
        recordNumber: medicalRecord.recordNumber,
        email: medicalRecord.patient.user.email,
      });
    } catch (e) {
      this.logger.warn(`Failed to queue notification: ${e.message}`);
    }

    return medicalRecord;
  }

  async findAll(query: MedicalRecordQueryDto, currentUser: any) {
    // Receptionist access restriction
    if (currentUser.role === RoleType.RECEPTIONIST) {
      throw new ForbiddenException('Access denied: Receptionists cannot access detailed clinical consultation records');
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.MedicalRecordWhereInput = {};

    // Resource privacy enforcement
    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    } else if (currentUser.role === RoleType.DOCTOR) {
      where.doctor = { userId: currentUser.id };
    }

    if (query.patientId) where.patientId = query.patientId;
    if (query.doctorId) where.doctorId = query.doctorId;
    if (query.status) where.status = query.status;

    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) where.createdAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.createdAt.lte = new Date(query.dateTo);
    }

    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { recordNumber: { contains: searchTerm, mode: 'insensitive' } },
        { chiefComplaint: { contains: searchTerm, mode: 'insensitive' } },
        { diagnosisSummary: { contains: searchTerm, mode: 'insensitive' } },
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

    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';

    const [records, total] = await Promise.all([
      this.prisma.medicalRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } }, department: true } },
          appointment: { select: { appointmentNumber: true, scheduledStart: true, type: true } },
        },
      }),
      this.prisma.medicalRecord.count({ where }),
    ]);

    return formatPaginatedResponse(records, total, page, limit);
  }

  async getPatientTimeline(patientId: string, query: MedicalRecordQueryDto, currentUser: any) {
    if (currentUser.role === RoleType.RECEPTIONIST) {
      throw new ForbiddenException('Access denied: Receptionists cannot access clinical medical records');
    }

    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Patient record '${patientId}' not found`);
    }

    // Patient Privacy Check
    if (currentUser.role === RoleType.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's medical timeline");
    }

    query.patientId = patientId;
    return this.findAll(query, currentUser);
  }

  async findOne(id: string, currentUser: any) {
    if (currentUser.role === RoleType.RECEPTIONIST) {
      throw new ForbiddenException('Access denied: Receptionists cannot access detailed clinical consultation records');
    }

    const record = await this.prisma.medicalRecord.findUnique({
      where: { id },
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
        doctor: { include: { user: { select: { firstName: true, lastName: true, email: true } }, department: true } },
        appointment: { select: { appointmentNumber: true, scheduledStart: true, scheduledEnd: true, type: true } },
      },
    });

    if (!record) {
      throw new NotFoundException(`Medical record '${id}' not found`);
    }

    // Resource Privacy Check
    if (currentUser.role === RoleType.PATIENT && record.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's medical record");
    }

    if (currentUser.role === RoleType.DOCTOR && record.doctor.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another doctor's consultation record");
    }

    return record;
  }

  async update(id: string, dto: UpdateMedicalRecordDto, currentUser: any) {
    const record = await this.findOne(id, currentUser);

    if (currentUser.role === RoleType.PATIENT || currentUser.role === RoleType.RECEPTIONIST) {
      throw new ForbiddenException('Access denied: Patients and Receptionists cannot modify medical consultation records');
    }

    if (currentUser.role === RoleType.DOCTOR && record.doctor.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot modify another doctor's consultation record");
    }

    return this.prisma.medicalRecord.update({
      where: { id },
      data: {
        chiefComplaint: dto.chiefComplaint,
        symptoms: dto.symptoms,
        clinicalNotes: dto.clinicalNotes,
        diagnosisSummary: dto.diagnosisSummary,
        treatmentNotes: dto.treatmentNotes,
        followUpNotes: dto.followUpNotes,
        status: dto.status || MedicalRecordStatus.AMENDED,
        temperature: dto.vitalSigns?.temperature ?? record.temperature,
        heartRate: dto.vitalSigns?.heartRate ?? record.heartRate,
        respiratoryRate: dto.vitalSigns?.respiratoryRate ?? record.respiratoryRate,
        bloodPressureSystolic: dto.vitalSigns?.bloodPressureSystolic ?? record.bloodPressureSystolic,
        bloodPressureDiastolic: dto.vitalSigns?.bloodPressureDiastolic ?? record.bloodPressureDiastolic,
        oxygenSaturation: dto.vitalSigns?.oxygenSaturation ?? record.oxygenSaturation,
        weight: dto.vitalSigns?.weight ?? record.weight,
        height: dto.vitalSigns?.height ?? record.height,
      },
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true } } } },
        doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
      },
    });
  }
}
