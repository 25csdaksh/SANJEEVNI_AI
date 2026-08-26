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
import { CreateDischargeRequestDto } from './dto/create-discharge-request.dto';
import { ReviewDischargeRequestDto } from './dto/review-discharge-request.dto';
import { CreateDischargeSummaryDto } from './dto/create-discharge-summary.dto';
import { UpdateDischargeSummaryDto } from './dto/update-discharge-summary.dto';
import { UpdateDischargeChecklistDto } from './dto/update-discharge-checklist.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import {
  AdmissionStatus,
  BedStatus,
  DischargeRequestStatus,
  DischargeSummaryStatus,
  InvoiceStatus,
  Prisma,
} from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';

@Injectable()
export class DischargeService {
  private readonly logger = new Logger(DischargeService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  // --- DISCHARGE REQUESTS ---
  async createDischargeRequest(dto: CreateDischargeRequestDto, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: dto.admissionId },
      include: { patient: true },
    });

    if (!admission) throw new NotFoundException(`Admission '${dto.admissionId}' not found`);

    if (admission.status === AdmissionStatus.DISCHARGED || admission.status === AdmissionStatus.CANCELLED) {
      throw new BadRequestException(`Cannot request discharge for admission in '${admission.status}' status`);
    }

    const existingPending = await this.prisma.dischargeRequest.findFirst({
      where: {
        admissionId: dto.admissionId,
        status: { in: [DischargeRequestStatus.REQUESTED, DischargeRequestStatus.UNDER_REVIEW, DischargeRequestStatus.APPROVED] },
      },
    });

    if (existingPending) {
      throw new ConflictException(`A discharge request already exists for admission '${admission.admissionNumber}' (${existingPending.status})`);
    }

    return this.prisma.dischargeRequest.create({
      data: {
        admissionId: dto.admissionId,
        patientId: admission.patientId,
        requestedById: currentUser.id,
        reason: dto.reason,
        notes: dto.notes,
      },
      include: {
        admission: true,
        patient: { include: { user: { select: { firstName: true, lastName: true } } } },
        requestedBy: { select: { firstName: true, lastName: true } },
      },
    });
  }

  async findAllDischargeRequests(
    query: PaginationQueryDto & { status?: DischargeRequestStatus; doctorId?: string; admissionId?: string },
    currentUser: any,
  ) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.DischargeRequestWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.admissionId) where.admissionId = query.admissionId;

    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    }

    const [requests, total] = await Promise.all([
      this.prisma.dischargeRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { requestedAt: 'desc' },
        include: {
          admission: { include: { doctor: { include: { user: { select: { firstName: true, lastName: true } } } }, ward: true, bed: true } },
          patient: { include: { user: { select: { firstName: true, lastName: true } } } },
          requestedBy: { select: { firstName: true, lastName: true } },
          reviewedBy: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.dischargeRequest.count({ where }),
    ]);

    return formatPaginatedResponse(requests, total, page, limit);
  }

  async findOneDischargeRequest(id: string) {
    const request = await this.prisma.dischargeRequest.findUnique({
      where: { id },
      include: {
        admission: { include: { doctor: true, ward: true, room: true, bed: true } },
        patient: { include: { user: { select: { firstName: true, lastName: true, phone: true } } } },
        requestedBy: { select: { firstName: true, lastName: true } },
        reviewedBy: { select: { firstName: true, lastName: true } },
      },
    });
    if (!request) throw new NotFoundException(`Discharge request '${id}' not found`);
    return request;
  }

  async reviewRequest(id: string, dto: ReviewDischargeRequestDto, currentUser: any) {
    await this.findOneDischargeRequest(id);
    return this.prisma.dischargeRequest.update({
      where: { id },
      data: {
        status: DischargeRequestStatus.UNDER_REVIEW,
        reviewedById: currentUser.id,
        reviewedAt: new Date(),
        notes: dto.notes,
      },
    });
  }

  async approveRequest(id: string, dto: ReviewDischargeRequestDto, currentUser: any) {
    const request = await this.findOneDischargeRequest(id);

    return this.prisma.$transaction(async (tx) => {
      const updatedRequest = await tx.dischargeRequest.update({
        where: { id },
        data: {
          status: DischargeRequestStatus.APPROVED,
          reviewedById: currentUser.id,
          reviewedAt: new Date(),
          notes: dto.notes,
        },
      });

      await tx.admission.update({
        where: { id: request.admissionId },
        data: { status: AdmissionStatus.DISCHARGE_PENDING },
      });

      return updatedRequest;
    });
  }

  async rejectRequest(id: string, dto: ReviewDischargeRequestDto, currentUser: any) {
    await this.findOneDischargeRequest(id);
    return this.prisma.dischargeRequest.update({
      where: { id },
      data: {
        status: DischargeRequestStatus.REJECTED,
        reviewedById: currentUser.id,
        reviewedAt: new Date(),
        notes: dto.notes,
      },
    });
  }

  // --- DISCHARGE SUMMARY ---
  async createDischargeSummary(dto: CreateDischargeSummaryDto, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: dto.admissionId },
      include: { doctor: true, patient: true },
    });

    if (!admission) throw new NotFoundException(`Admission '${dto.admissionId}' not found`);

    const existing = await this.prisma.dischargeSummary.findUnique({
      where: { admissionId: dto.admissionId },
    });

    if (existing) {
      throw new ConflictException(`Discharge summary already exists for admission '${admission.admissionNumber}' (${existing.summaryNumber})`);
    }

    const year = new Date().getFullYear();
    const count = await this.prisma.dischargeSummary.count();
    const summaryNumber = `DS-${year}-${String(count + 1).padStart(6, '0')}`;

    return this.prisma.$transaction(async (tx) => {
      const summary = await tx.dischargeSummary.create({
        data: {
          summaryNumber,
          admissionId: dto.admissionId,
          patientId: admission.patientId,
          doctorId: admission.doctorId,
          admissionDate: admission.admissionDate,
          dischargeDate: dto.dischargeDate ? new Date(dto.dischargeDate) : null,
          admissionReason: dto.admissionReason,
          finalDiagnosis: dto.finalDiagnosis,
          secondaryDiagnosis: dto.secondaryDiagnosis,
          clinicalSummary: dto.clinicalSummary,
          treatmentSummary: dto.treatmentSummary,
          procedureSummary: dto.procedureSummary,
          investigationSummary: dto.investigationSummary,
          hospitalCourse: dto.hospitalCourse,
          conditionAtDischarge: dto.conditionAtDischarge,
          followUpInstructions: dto.followUpInstructions,
          dietAdvice: dto.dietAdvice,
          activityAdvice: dto.activityAdvice,
          warningSigns: dto.warningSigns,
          dischargeNotes: dto.dischargeNotes,
          status: DischargeSummaryStatus.DRAFT,
          preparedById: currentUser.id,
        },
        include: {
          doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
          patient: { include: { user: { select: { firstName: true, lastName: true } } } },
          admission: true,
        },
      });

      // Auto-initialize DischargeChecklist if absent
      await tx.dischargeChecklist.upsert({
        where: { admissionId: dto.admissionId },
        update: { clinicalSummaryDone: true, finalDiagnosisDone: true },
        create: {
          admissionId: dto.admissionId,
          clinicalSummaryDone: true,
          finalDiagnosisDone: true,
        },
      });

      return summary;
    });
  }

  async findAllDischargeSummaries(
    query: PaginationQueryDto & { status?: DischargeSummaryStatus; doctorId?: string; patientId?: string },
    currentUser: any,
  ) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.DischargeSummaryWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.doctorId) where.doctorId = query.doctorId;

    // Patient Privacy: Patient can only view own FINAL or AMENDED summaries
    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
      where.status = { in: [DischargeSummaryStatus.FINAL, DischargeSummaryStatus.AMENDED] };
    } else if (query.patientId) {
      where.patientId = query.patientId;
    }

    const [summaries, total] = await Promise.all([
      this.prisma.dischargeSummary.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
          patient: { include: { user: { select: { firstName: true, lastName: true } } } },
          admission: { include: { ward: true, room: true, bed: true } },
        },
      }),
      this.prisma.dischargeSummary.count({ where }),
    ]);

    return formatPaginatedResponse(summaries, total, page, limit);
  }

  async findOneDischargeSummary(id: string, currentUser: any) {
    const summary = await this.prisma.dischargeSummary.findUnique({
      where: { id },
      include: {
        doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
        patient: { include: { user: { select: { firstName: true, lastName: true, phone: true } } } },
        admission: { include: { ward: true, room: true, bed: true, department: true } },
        preparedBy: { select: { firstName: true, lastName: true } },
        approvedBy: { select: { firstName: true, lastName: true } },
      },
    });

    if (!summary) throw new NotFoundException(`Discharge summary '${id}' not found`);

    if (currentUser.role === RoleType.PATIENT) {
      if (summary.patient.userId !== currentUser.id) {
        throw new ForbiddenException("Access denied: You cannot view another patient's discharge summary");
      }
      if (summary.status === DischargeSummaryStatus.DRAFT) {
        throw new ForbiddenException("Access denied: Patient cannot view DRAFT discharge summaries");
      }
    }

    return summary;
  }

  async getSummaryByAdmission(admissionId: string, currentUser: any) {
    const summary = await this.prisma.dischargeSummary.findUnique({
      where: { admissionId },
      include: {
        doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
        patient: { include: { user: { select: { firstName: true, lastName: true } } } },
        admission: { include: { ward: true, room: true, bed: true } },
      },
    });

    if (!summary) throw new NotFoundException(`Discharge summary for admission '${admissionId}' not found`);

    if (currentUser.role === RoleType.PATIENT) {
      if (summary.patient.userId !== currentUser.id) {
        throw new ForbiddenException("Access denied: You cannot view another patient's discharge summary");
      }
      if (summary.status === DischargeSummaryStatus.DRAFT) {
        throw new ForbiddenException("Access denied: Patient cannot view DRAFT discharge summaries");
      }
    }

    return summary;
  }

  async updateDischargeSummary(id: string, dto: UpdateDischargeSummaryDto, currentUser: any) {
    const summary = await this.findOneDischargeSummary(id, currentUser);

    if (summary.status === DischargeSummaryStatus.CANCELLED) {
      throw new BadRequestException('Cannot update a cancelled discharge summary');
    }

    // Clinical record integrity rule: If already FINAL, updating marks status as AMENDED
    const newStatus = summary.status === DischargeSummaryStatus.FINAL ? DischargeSummaryStatus.AMENDED : summary.status;

    return this.prisma.dischargeSummary.update({
      where: { id },
      data: {
        finalDiagnosis: dto.finalDiagnosis,
        secondaryDiagnosis: dto.secondaryDiagnosis,
        clinicalSummary: dto.clinicalSummary,
        treatmentSummary: dto.treatmentSummary,
        procedureSummary: dto.procedureSummary,
        investigationSummary: dto.investigationSummary,
        conditionAtDischarge: dto.conditionAtDischarge,
        followUpInstructions: dto.followUpInstructions,
        dietAdvice: dto.dietAdvice,
        activityAdvice: dto.activityAdvice,
        warningSigns: dto.warningSigns,
        dischargeNotes: dto.dischargeNotes,
        dischargeDate: dto.dischargeDate ? new Date(dto.dischargeDate) : undefined,
        status: newStatus,
      },
    });
  }

  async finalizeDischargeSummary(id: string, currentUser: any) {
    const summary = await this.findOneDischargeSummary(id, currentUser);

    if (summary.status === DischargeSummaryStatus.FINAL) {
      throw new BadRequestException(`Discharge summary '${summary.summaryNumber}' is already FINAL`);
    }

    return this.prisma.$transaction(async (tx) => {
      const finalized = await tx.dischargeSummary.update({
        where: { id },
        data: {
          status: DischargeSummaryStatus.FINAL,
          approvedById: currentUser.id,
          approvedAt: new Date(),
          dischargeDate: summary.dischargeDate || new Date(),
        },
      });

      // Update checklist
      await tx.dischargeChecklist.upsert({
        where: { admissionId: summary.admissionId },
        update: { clinicalSummaryDone: true, finalDiagnosisDone: true },
        create: {
          admissionId: summary.admissionId,
          clinicalSummaryDone: true,
          finalDiagnosisDone: true,
        },
      });

      return finalized;
    });
  }

  // --- DISCHARGE CHECKLIST ---
  async getChecklist(admissionId: string) {
    let checklist = await this.prisma.dischargeChecklist.findUnique({
      where: { admissionId },
    });

    if (!checklist) {
      checklist = await this.prisma.dischargeChecklist.create({
        data: { admissionId },
      });
    }

    return checklist;
  }

  async updateChecklist(admissionId: string, dto: UpdateDischargeChecklistDto, currentUser: any) {
    await this.getChecklist(admissionId);

    return this.prisma.dischargeChecklist.update({
      where: { admissionId },
      data: {
        ...dto,
        updatedById: currentUser.id,
      },
    });
  }

  // --- FINAL DISCHARGE & ATOMIC BED RELEASE ---
  async finalizeDischarge(admissionId: string, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: admissionId },
      include: { bed: true, patient: true },
    });

    if (!admission) throw new NotFoundException(`Admission record '${admissionId}' not found`);

    if (admission.status === AdmissionStatus.DISCHARGED) {
      throw new BadRequestException(`Admission '${admission.admissionNumber}' is already DISCHARGED`);
    }

    // 1. Discharge Summary check
    const summary = await this.prisma.dischargeSummary.findUnique({
      where: { admissionId },
    });

    if (!summary || (summary.status !== DischargeSummaryStatus.FINAL && summary.status !== DischargeSummaryStatus.AMENDED)) {
      throw new BadRequestException("Final discharge requires a FINALized Discharge Summary");
    }

    // 2. Billing Verification check
    const unpaidInvoices = await this.prisma.invoice.findMany({
      where: {
        patientId: admission.patientId,
        status: { in: [InvoiceStatus.DRAFT, InvoiceStatus.ISSUED, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.OVERDUE] },
      },
    });

    const checklist = await this.getChecklist(admissionId);

    if (unpaidInvoices.length > 0 && !checklist.billingCleared) {
      throw new BadRequestException(
        `Patient has ${unpaidInvoices.length} outstanding invoice(s). Billing clearance or invoice payment required prior to final discharge.`,
      );
    }

    // 3. Atomic Prisma Transaction: Discharge Admission & Release Bed to AVAILABLE
    return this.prisma.$transaction(async (tx) => {
      // Mark Admission DISCHARGED
      const dischargedAdmission = await tx.admission.update({
        where: { id: admissionId },
        data: {
          status: AdmissionStatus.DISCHARGED,
          dischargedAt: new Date(),
        },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
          ward: true,
          room: true,
          bed: true,
        },
      });

      // Release Bed to AVAILABLE
      await tx.bed.update({
        where: { id: admission.bedId },
        data: { status: BedStatus.AVAILABLE },
      });

      // Mark Checklist Bed Release Ready
      await tx.dischargeChecklist.update({
        where: { admissionId },
        data: {
          bedReleaseReady: true,
          billingCleared: true,
          updatedById: currentUser.id,
        },
      });

      // Queue BullMQ PatientDischarged event
      await this.notificationQueue.add('PatientDischarged', {
        admissionId: dischargedAdmission.id,
        admissionNumber: dischargedAdmission.admissionNumber,
        patientId: dischargedAdmission.patientId,
        dischargedAt: dischargedAdmission.dischargedAt,
      });

      return dischargedAdmission;
    });
  }

  // --- DISCHARGE HISTORY ---
  async getPatientDischarges(patientId: string, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundException(`Patient record '${patientId}' not found`);

    if (currentUser.role === RoleType.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's discharge history");
    }

    const where: Prisma.DischargeSummaryWhereInput = { patientId };
    if (currentUser.role === RoleType.PATIENT) {
      where.status = { in: [DischargeSummaryStatus.FINAL, DischargeSummaryStatus.AMENDED] };
    }

    return this.prisma.dischargeSummary.findMany({
      where,
      orderBy: { dischargeDate: 'desc' },
      include: {
        doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
        admission: { include: { ward: true, room: true, bed: true } },
      },
    });
  }
}
