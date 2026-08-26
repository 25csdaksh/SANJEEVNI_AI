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
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { AppointmentQueryDto } from './dto/appointment-query.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  async create(dto: CreateAppointmentDto, currentUser: any) {
    const start = new Date(dto.scheduledStart);
    const end = new Date(dto.scheduledEnd);
    const now = new Date();

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid date format for scheduledStart or scheduledEnd');
    }

    if (start < now) {
      throw new BadRequestException('Appointment start time cannot be in the past');
    }

    if (end <= start) {
      throw new BadRequestException('Appointment end time must be after start time');
    }

    // If PATIENT role is creating, enforce patientId matches their patient record
    let patientId = dto.patientId;
    if (currentUser.role === RoleType.PATIENT) {
      const patientRecord = await this.prisma.patient.findUnique({
        where: { userId: currentUser.id },
      });
      if (!patientRecord) {
        throw new BadRequestException('Patient record not found for your user account');
      }
      patientId = patientRecord.id;
    }

    // Validate Patient
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
      include: { user: true },
    });
    if (!patient || !patient.user.isActive) {
      throw new NotFoundException(`Patient record '${patientId}' not found or inactive`);
    }

    // Validate Doctor
    const doctor = await this.prisma.doctor.findUnique({
      where: { id: dto.doctorId },
      include: { user: true },
    });
    if (!doctor || !doctor.user.isActive) {
      throw new NotFoundException(`Doctor record '${dto.doctorId}' not found or inactive`);
    }

    // Validate Department
    const department = await this.prisma.department.findUnique({
      where: { id: dto.departmentId },
    });
    if (!department || department.status !== 'ACTIVE') {
      throw new NotFoundException(`Department '${dto.departmentId}' not found or inactive`);
    }

    // Verify doctor belongs to requested department
    if (doctor.departmentId && doctor.departmentId !== dto.departmentId) {
      throw new BadRequestException(
        `Doctor '${doctor.doctorId}' is not assigned to Department '${department.name}'`,
      );
    }

    // Execute in Prisma Transaction to prevent concurrency double-booking
    const appointment = await this.prisma.$transaction(async (tx) => {
      // Overlap Conflict Check: scheduledStart < end AND scheduledEnd > start
      const conflict = await tx.appointment.findFirst({
        where: {
          doctorId: dto.doctorId,
          status: {
            notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW],
          },
          scheduledStart: { lt: end },
          scheduledEnd: { gt: start },
        },
      });

      if (conflict) {
        throw new ConflictException(
          `Doctor is already booked between ${conflict.scheduledStart.toISOString()} and ${conflict.scheduledEnd.toISOString()}`,
        );
      }

      const year = new Date().getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const appointmentNumber = `APT-${year}-${randomNum}`;

      return tx.appointment.create({
        data: {
          appointmentNumber,
          patientId,
          doctorId: dto.doctorId,
          departmentId: dto.departmentId,
          scheduledStart: start,
          scheduledEnd: end,
          type: dto.type,
          reason: dto.reason,
          notes: dto.notes,
          createdById: currentUser.id,
          status: AppointmentStatus.PENDING,
        },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          department: true,
        },
      });
    });

    // Queue notification job in background
    try {
      await this.notificationQueue.add('sendAppointmentReminder', {
        appointmentId: appointment.id,
        appointmentNumber: appointment.appointmentNumber,
        email: appointment.patient.user.email,
        scheduledStart: appointment.scheduledStart,
      });
    } catch (e) {
      this.logger.warn(`Failed to queue notification: ${e.message}`);
    }

    return appointment;
  }

  async findAll(query: AppointmentQueryDto, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.AppointmentWhereInput = {};

    // Resource-level RBAC filtering
    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    } else if (currentUser.role === RoleType.DOCTOR) {
      where.doctor = { userId: currentUser.id };
    }

    if (query.status) where.status = query.status;
    if (query.type) where.type = query.type;
    if (query.doctorId) where.doctorId = query.doctorId;
    if (query.patientId) where.patientId = query.patientId;
    if (query.departmentId) where.departmentId = query.departmentId;

    if (query.date) {
      const targetDate = new Date(query.date);
      if (!isNaN(targetDate.getTime())) {
        const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
        where.scheduledStart = { gte: startOfDay, lte: endOfDay };
      }
    } else if (query.dateFrom || query.dateTo) {
      where.scheduledStart = {};
      if (query.dateFrom) where.scheduledStart.gte = new Date(query.dateFrom);
      if (query.dateTo) where.scheduledStart.lte = new Date(query.dateTo);
    }

    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { appointmentNumber: { contains: searchTerm, mode: 'insensitive' } },
        { reason: { contains: searchTerm, mode: 'insensitive' } },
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
        {
          doctor: {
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

    const sortBy = query.sortBy || 'scheduledStart';
    const sortOrder = query.sortOrder || 'asc';

    const [appointments, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
          department: true,
        },
      }),
      this.prisma.appointment.count({ where }),
    ]);

    return formatPaginatedResponse(appointments, total, page, limit);
  }

  async findOne(id: string, currentUser?: any) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
        doctor: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
        department: true,
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    if (!appointment) {
      throw new NotFoundException(`Appointment '${id}' not found`);
    }

    // Resource-level Privacy Check
    if (currentUser) {
      if (currentUser.role === RoleType.PATIENT && appointment.patient.userId !== currentUser.id) {
        throw new ForbiddenException("Access denied: You cannot view another patient's appointment");
      }
      if (currentUser.role === RoleType.DOCTOR && appointment.doctor.userId !== currentUser.id) {
        throw new ForbiddenException("Access denied: You cannot view another doctor's appointment");
      }
    }

    return appointment;
  }

  async update(id: string, dto: UpdateAppointmentDto, currentUser: any) {
    const appointment = await this.findOne(id, currentUser);

    if (appointment.status === AppointmentStatus.COMPLETED || appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException(`Cannot update appointment in ${appointment.status} status`);
    }

    return this.prisma.appointment.update({
      where: { id },
      data: dto,
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true } } } },
        doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
        department: true,
      },
    });
  }

  async confirm(id: string, currentUser: any) {
    const appointment = await this.findOne(id, currentUser);

    if (appointment.status !== AppointmentStatus.PENDING) {
      throw new BadRequestException(`Only PENDING appointments can be confirmed. Current status: ${appointment.status}`);
    }

    return this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.CONFIRMED },
    });
  }

  async cancel(id: string, dto: CancelAppointmentDto, currentUser: any) {
    const appointment = await this.findOne(id, currentUser);

    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw new BadRequestException('Completed appointments cannot be cancelled');
    }
    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Appointment is already cancelled');
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        status: AppointmentStatus.CANCELLED,
        cancellationReason: dto.cancellationReason,
      },
    });
  }

  async reschedule(id: string, dto: RescheduleAppointmentDto, currentUser: any) {
    const appointment = await this.findOne(id, currentUser);

    if (appointment.status === AppointmentStatus.COMPLETED || appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException(`Cannot reschedule appointment in ${appointment.status} status`);
    }

    const start = new Date(dto.newScheduledStart);
    const end = new Date(dto.newScheduledEnd);
    const now = new Date();

    if (start < now) {
      throw new BadRequestException('New scheduled start time cannot be in the past');
    }
    if (end <= start) {
      throw new BadRequestException('New scheduled end time must be after start time');
    }

    // Overlap Conflict Check for Rescheduling Slot
    return this.prisma.$transaction(async (tx) => {
      const conflict = await tx.appointment.findFirst({
        where: {
          doctorId: appointment.doctorId,
          id: { not: id },
          status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] },
          scheduledStart: { lt: end },
          scheduledEnd: { gt: start },
        },
      });

      if (conflict) {
        throw new ConflictException(
          `Doctor is already booked between ${conflict.scheduledStart.toISOString()} and ${conflict.scheduledEnd.toISOString()}`,
        );
      }

      return tx.appointment.update({
        where: { id },
        data: {
          scheduledStart: start,
          scheduledEnd: end,
          status: AppointmentStatus.RESCHEDULED,
          reason: dto.reason || appointment.reason,
        },
      });
    });
  }

  async complete(id: string, currentUser: any) {
    const appointment = await this.findOne(id, currentUser);

    if (appointment.status !== AppointmentStatus.CONFIRMED && appointment.status !== AppointmentStatus.RESCHEDULED) {
      throw new BadRequestException(`Only CONFIRMED or RESCHEDULED appointments can be completed. Current status: ${appointment.status}`);
    }

    return this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.COMPLETED },
    });
  }

  async noShow(id: string, currentUser: any) {
    const appointment = await this.findOne(id, currentUser);

    if (appointment.status !== AppointmentStatus.CONFIRMED && appointment.status !== AppointmentStatus.RESCHEDULED) {
      throw new BadRequestException(`Only CONFIRMED or RESCHEDULED appointments can be marked as NO_SHOW. Current status: ${appointment.status}`);
    }

    return this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.NO_SHOW },
    });
  }
}
