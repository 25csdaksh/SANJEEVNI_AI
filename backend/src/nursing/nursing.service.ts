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
import { CreateNursingAssignmentDto } from './dto/create-nursing-assignment.dto';
import { UpdateNursingAssignmentDto } from './dto/update-nursing-assignment.dto';
import { CreateVitalDto } from './dto/create-vital.dto';
import { CreateNursingNoteDto } from './dto/create-nursing-note.dto';
import { UpdateNursingNoteDto } from './dto/update-nursing-note.dto';
import { CreateCareTaskDto } from './dto/create-care-task.dto';
import { UpdateCareTaskDto } from './dto/update-care-task.dto';
import { CreateMedicationAdminDto } from './dto/create-medication-admin.dto';
import { CreateFluidRecordDto } from './dto/create-fluid-record.dto';
import { CreateHandoverDto } from './dto/create-handover.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import {
  AdmissionStatus,
  AssignmentStatus,
  MedicationAdminStatus,
  PrescriptionStatus,
  Prisma,
  TaskStatus,
} from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';

@Injectable()
export class NursingService {
  private readonly logger = new Logger(NursingService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  // --- NURSING ASSIGNMENTS ---
  async createAssignment(dto: CreateNursingAssignmentDto, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({ where: { id: dto.admissionId } });
    if (!admission) throw new NotFoundException(`Admission '${dto.admissionId}' not found`);

    if (
      admission.status === AdmissionStatus.DISCHARGED ||
      admission.status === AdmissionStatus.CANCELLED
    ) {
      throw new BadRequestException(`Cannot assign nurse to an admission with status '${admission.status}'`);
    }

    const nurse = await this.prisma.user.findUnique({
      where: { id: dto.nurseId },
      include: { role: true },
    });
    if (!nurse || nurse.role.name !== RoleType.NURSE) {
      throw new BadRequestException(`User '${dto.nurseId}' is not registered with the NURSE role`);
    }

    const ward = await this.prisma.ward.findUnique({ where: { id: dto.wardId } });
    if (!ward) throw new NotFoundException(`Ward '${dto.wardId}' not found`);

    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);
    if (endTime <= startTime) {
      throw new BadRequestException('Shift endTime must be strictly after startTime');
    }

    return this.prisma.nursingAssignment.create({
      data: {
        admissionId: dto.admissionId,
        nurseId: dto.nurseId,
        wardId: dto.wardId,
        shift: dto.shift,
        startTime,
        endTime,
        assignedById: currentUser.id,
      },
      include: {
        nurse: { select: { id: true, firstName: true, lastName: true, email: true } },
        ward: true,
        admission: true,
      },
    });
  }

  async findAllAssignments(query: PaginationQueryDto & { nurseId?: string; wardId?: string; admissionId?: string }, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.NursingAssignmentWhereInput = {};
    if (query.nurseId) where.nurseId = query.nurseId;
    if (query.wardId) where.wardId = query.wardId;
    if (query.admissionId) where.admissionId = query.admissionId;

    if (currentUser.role === RoleType.NURSE) {
      where.nurseId = currentUser.id;
    }

    const [assignments, total] = await Promise.all([
      this.prisma.nursingAssignment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          nurse: { select: { firstName: true, lastName: true } },
          ward: true,
          admission: { include: { patient: { include: { user: { select: { firstName: true, lastName: true } } } } } },
        },
      }),
      this.prisma.nursingAssignment.count({ where }),
    ]);

    return formatPaginatedResponse(assignments, total, page, limit);
  }

  async findOneAssignment(id: string) {
    const assignment = await this.prisma.nursingAssignment.findUnique({
      where: { id },
      include: {
        nurse: { select: { firstName: true, lastName: true, email: true } },
        ward: true,
        admission: { include: { patient: true } },
        assignedBy: { select: { firstName: true, lastName: true } },
      },
    });
    if (!assignment) throw new NotFoundException(`Nursing assignment '${id}' not found`);
    return assignment;
  }

  async updateAssignment(id: string, dto: UpdateNursingAssignmentDto) {
    await this.findOneAssignment(id);
    return this.prisma.nursingAssignment.update({
      where: { id },
      data: {
        shift: dto.shift,
        status: dto.status,
        startTime: dto.startTime ? new Date(dto.startTime) : undefined,
        endTime: dto.endTime ? new Date(dto.endTime) : undefined,
      },
    });
  }

  async completeAssignment(id: string) {
    await this.findOneAssignment(id);
    return this.prisma.nursingAssignment.update({
      where: { id },
      data: { status: AssignmentStatus.COMPLETED },
    });
  }

  // --- VITAL SIGNS ---
  async recordVitals(dto: CreateVitalDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({ where: { id: dto.patientId } });
    if (!patient) throw new NotFoundException(`Patient '${dto.patientId}' not found`);

    if (dto.admissionId) {
      const admission = await this.prisma.admission.findUnique({ where: { id: dto.admissionId } });
      if (!admission) throw new NotFoundException(`Admission '${dto.admissionId}' not found`);
    }

    // Physiological bounds validation
    if (dto.temperature !== undefined && (dto.temperature < 30 || dto.temperature > 45)) {
      throw new BadRequestException('Temperature must be within physiological bounds (30°C - 45°C)');
    }
    if (dto.heartRate !== undefined && (dto.heartRate < 1 || dto.heartRate > 300)) {
      throw new BadRequestException('Heart rate must be between 1 and 300 bpm');
    }
    if (dto.respiratoryRate !== undefined && (dto.respiratoryRate < 1 || dto.respiratoryRate > 100)) {
      throw new BadRequestException('Respiratory rate must be between 1 and 100');
    }
    if (dto.bloodPressureSystolic !== undefined && dto.bloodPressureSystolic <= 0) {
      throw new BadRequestException('Systolic blood pressure must be positive');
    }
    if (dto.bloodPressureDiastolic !== undefined && dto.bloodPressureDiastolic <= 0) {
      throw new BadRequestException('Diastolic blood pressure must be positive');
    }
    if (dto.oxygenSaturation !== undefined && (dto.oxygenSaturation < 0 || dto.oxygenSaturation > 100)) {
      throw new BadRequestException('Oxygen saturation SpO2 must be between 0% and 100%');
    }
    if (dto.painScore !== undefined && (dto.painScore < 0 || dto.painScore > 10)) {
      throw new BadRequestException('Pain score must be between 0 and 10');
    }

    return this.prisma.patientVital.create({
      data: {
        patientId: dto.patientId,
        admissionId: dto.admissionId,
        recordedById: currentUser.id,
        temperature: dto.temperature,
        heartRate: dto.heartRate,
        respiratoryRate: dto.respiratoryRate,
        bloodPressureSystolic: dto.bloodPressureSystolic,
        bloodPressureDiastolic: dto.bloodPressureDiastolic,
        oxygenSaturation: dto.oxygenSaturation,
        weight: dto.weight,
        height: dto.height,
        painScore: dto.painScore,
        notes: dto.notes,
      },
      include: {
        recordedBy: { select: { firstName: true, lastName: true } },
      },
    });
  }

  async getAdmissionVitals(admissionId: string, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: admissionId },
      include: { patient: true },
    });
    if (!admission) throw new NotFoundException(`Admission '${admissionId}' not found`);

    if (currentUser.role === RoleType.PATIENT && admission.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's vitals");
    }

    return this.prisma.patientVital.findMany({
      where: { admissionId },
      orderBy: { recordedAt: 'desc' },
      include: { recordedBy: { select: { firstName: true, lastName: true } } },
    });
  }

  // --- NURSING NOTES ---
  async createNote(dto: CreateNursingNoteDto, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({ where: { id: dto.admissionId } });
    if (!admission) throw new NotFoundException(`Admission '${dto.admissionId}' not found`);

    return this.prisma.nursingNote.create({
      data: {
        admissionId: dto.admissionId,
        patientId: dto.patientId,
        nurseId: currentUser.id,
        noteType: dto.noteType,
        content: dto.content,
      },
      include: {
        nurse: { select: { firstName: true, lastName: true } },
      },
    });
  }

  async findAllNotes(query: PaginationQueryDto & { admissionId?: string; patientId?: string }, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.NursingNoteWhereInput = {};
    if (query.admissionId) where.admissionId = query.admissionId;

    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    } else if (query.patientId) {
      where.patientId = query.patientId;
    }

    const [notes, total] = await Promise.all([
      this.prisma.nursingNote.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          nurse: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.nursingNote.count({ where }),
    ]);

    return formatPaginatedResponse(notes, total, page, limit);
  }

  async updateNote(id: string, dto: UpdateNursingNoteDto, currentUser: any) {
    const note = await this.prisma.nursingNote.findUnique({ where: { id } });
    if (!note) throw new NotFoundException(`Nursing note '${id}' not found`);

    if (currentUser.role !== RoleType.SUPER_ADMIN && currentUser.role !== RoleType.ADMIN && note.nurseId !== currentUser.id) {
      throw new ForbiddenException('Only the authoring nurse or admin can amend this note');
    }

    return this.prisma.nursingNote.update({
      where: { id },
      data: {
        noteType: dto.noteType,
        content: dto.content,
      },
    });
  }

  // --- CARE TASKS ---
  async createTask(dto: CreateCareTaskDto) {
    const admission = await this.prisma.admission.findUnique({ where: { id: dto.admissionId } });
    if (!admission) throw new NotFoundException(`Admission '${dto.admissionId}' not found`);

    return this.prisma.nursingCareTask.create({
      data: {
        admissionId: dto.admissionId,
        patientId: dto.patientId,
        assignedToId: dto.assignedToId,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
      },
      include: {
        assignedTo: { select: { firstName: true, lastName: true } },
      },
    });
  }

  async startTask(id: string) {
    const task = await this.prisma.nursingCareTask.findUnique({ where: { id } });
    if (!task) throw new NotFoundException(`Care task '${id}' not found`);

    if (task.status !== TaskStatus.PENDING) {
      throw new BadRequestException(`Task in '${task.status}' status cannot be started`);
    }

    return this.prisma.nursingCareTask.update({
      where: { id },
      data: { status: TaskStatus.IN_PROGRESS },
    });
  }

  async completeTask(id: string, currentUser: any) {
    const task = await this.prisma.nursingCareTask.findUnique({ where: { id } });
    if (!task) throw new NotFoundException(`Care task '${id}' not found`);

    if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.CANCELLED) {
      throw new BadRequestException(`Task is already in '${task.status}' status`);
    }

    return this.prisma.nursingCareTask.update({
      where: { id },
      data: {
        status: TaskStatus.COMPLETED,
        completedAt: new Date(),
        completedById: currentUser.id,
      },
    });
  }

  async cancelTask(id: string) {
    const task = await this.prisma.nursingCareTask.findUnique({ where: { id } });
    if (!task) throw new NotFoundException(`Care task '${id}' not found`);

    if (task.status === TaskStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel a completed care task');
    }

    return this.prisma.nursingCareTask.update({
      where: { id },
      data: { status: TaskStatus.CANCELLED },
    });
  }

  // --- MEDICATION ADMINISTRATION RECORD (MAR) ---
  async recordMedicationAdmin(dto: CreateMedicationAdminDto, currentUser: any) {
    const item = await this.prisma.prescriptionItem.findUnique({
      where: { id: dto.prescriptionItemId },
      include: { prescription: true },
    });
    if (!item) throw new NotFoundException(`Prescription item '${dto.prescriptionItemId}' not found`);

    if (item.prescription.status !== PrescriptionStatus.ACTIVE) {
      throw new BadRequestException(`Prescription is not ACTIVE (current status: '${item.prescription.status}')`);
    }

    if (item.prescription.patientId !== dto.patientId) {
      throw new BadRequestException("Prescription item does not match patient ID");
    }

    const admission = await this.prisma.admission.findUnique({ where: { id: dto.admissionId } });
    if (!admission || admission.patientId !== dto.patientId) {
      throw new BadRequestException("Admission does not belong to specified patient");
    }

    // Duplicate check for ADMINISTERED status at same scheduled time
    const existing = await this.prisma.medicationAdministration.findFirst({
      where: {
        prescriptionItemId: dto.prescriptionItemId,
        admissionId: dto.admissionId,
        scheduledAt: new Date(dto.scheduledAt),
        status: MedicationAdminStatus.ADMINISTERED,
      },
    });
    if (existing) {
      throw new ConflictException("Medication has already been administered for this scheduled dose time");
    }

    return this.prisma.medicationAdministration.create({
      data: {
        prescriptionItemId: dto.prescriptionItemId,
        admissionId: dto.admissionId,
        patientId: dto.patientId,
        administeredById: currentUser.id,
        scheduledAt: new Date(dto.scheduledAt),
        administeredAt: dto.status === MedicationAdminStatus.ADMINISTERED ? new Date() : null,
        status: dto.status || MedicationAdminStatus.ADMINISTERED,
        dose: dto.dose || item.dosage,
        route: dto.route || item.route,
        reason: dto.reason,
        notes: dto.notes,
      },
      include: {
        prescriptionItem: true,
        administeredBy: { select: { firstName: true, lastName: true } },
      },
    });
  }

  async updateMedicationStatus(id: string, status: MedicationAdminStatus, reason: string, currentUser: any) {
    const admin = await this.prisma.medicationAdministration.findUnique({ where: { id } });
    if (!admin) throw new NotFoundException(`Medication administration record '${id}' not found`);

    return this.prisma.medicationAdministration.update({
      where: { id },
      data: {
        status,
        reason,
        administeredById: currentUser.id,
      },
    });
  }

  // --- FLUID INTAKE / OUTPUT ---
  async recordFluid(dto: CreateFluidRecordDto, currentUser: any) {
    if (dto.volume <= 0) {
      throw new BadRequestException('Fluid volume must be greater than zero');
    }

    const admission = await this.prisma.admission.findUnique({ where: { id: dto.admissionId } });
    if (!admission) throw new NotFoundException(`Admission '${dto.admissionId}' not found`);

    return this.prisma.patientFluidRecord.create({
      data: {
        admissionId: dto.admissionId,
        patientId: dto.patientId,
        recordedById: currentUser.id,
        type: dto.type,
        volume: dto.volume,
        unit: dto.unit || 'ml',
        source: dto.source,
        notes: dto.notes,
      },
      include: {
        recordedBy: { select: { firstName: true, lastName: true } },
      },
    });
  }

  async getAdmissionFluids(admissionId: string, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: admissionId },
      include: { patient: true },
    });
    if (!admission) throw new NotFoundException(`Admission '${admissionId}' not found`);

    if (currentUser.role === RoleType.PATIENT && admission.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's fluid records");
    }

    return this.prisma.patientFluidRecord.findMany({
      where: { admissionId },
      orderBy: { recordedAt: 'desc' },
      include: { recordedBy: { select: { firstName: true, lastName: true } } },
    });
  }

  // --- SHIFT HANDOVERS ---
  async createHandover(dto: CreateHandoverDto, currentUser: any) {
    const ward = await this.prisma.ward.findUnique({ where: { id: dto.wardId } });
    if (!ward) throw new NotFoundException(`Ward '${dto.wardId}' not found`);

    const toNurse = await this.prisma.user.findUnique({ where: { id: dto.toNurseId } });
    if (!toNurse) throw new NotFoundException(`Receiving nurse '${dto.toNurseId}' not found`);

    return this.prisma.nursingHandover.create({
      data: {
        wardId: dto.wardId,
        fromNurseId: currentUser.id,
        toNurseId: dto.toNurseId,
        shift: dto.shift,
        summary: dto.summary,
        criticalNotes: dto.criticalNotes,
        pendingTasks: dto.pendingTasks,
      },
      include: {
        ward: true,
        fromNurse: { select: { firstName: true, lastName: true } },
        toNurse: { select: { firstName: true, lastName: true } },
      },
    });
  }

  async findAllHandovers(query: PaginationQueryDto & { wardId?: string }, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.NursingHandoverWhereInput = {};
    if (query.wardId) where.wardId = query.wardId;

    if (currentUser.role === RoleType.NURSE) {
      where.OR = [{ fromNurseId: currentUser.id }, { toNurseId: currentUser.id }];
    }

    const [handovers, total] = await Promise.all([
      this.prisma.nursingHandover.findMany({
        where,
        skip,
        take: limit,
        orderBy: { handoverDate: 'desc' },
        include: {
          ward: true,
          fromNurse: { select: { firstName: true, lastName: true } },
          toNurse: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.nursingHandover.count({ where }),
    ]);

    return formatPaginatedResponse(handovers, total, page, limit);
  }

  // --- IPD CLINICAL TIMELINE ---
  async getIPDClinicalTimeline(admissionId: string, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: admissionId },
      include: { patient: true },
    });
    if (!admission) throw new NotFoundException(`Admission record '${admissionId}' not found`);

    if (currentUser.role === RoleType.PATIENT && admission.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's timeline");
    }

    const [vitals, notes, tasks, medications, fluids] = await Promise.all([
      this.prisma.patientVital.findMany({
        where: { admissionId },
        include: { recordedBy: { select: { firstName: true, lastName: true } } },
      }),
      this.prisma.nursingNote.findMany({
        where: { admissionId },
        include: { nurse: { select: { firstName: true, lastName: true } } },
      }),
      this.prisma.nursingCareTask.findMany({
        where: { admissionId },
        include: {
          assignedTo: { select: { firstName: true, lastName: true } },
          completedBy: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.medicationAdministration.findMany({
        where: { admissionId },
        include: {
          prescriptionItem: true,
          administeredBy: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.patientFluidRecord.findMany({
        where: { admissionId },
        include: { recordedBy: { select: { firstName: true, lastName: true } } },
      }),
    ]);

    // Build timeline events
    const timelineEvents = [
      ...vitals.map((v) => ({ type: 'VITAL_SIGNS', timestamp: v.recordedAt, data: v })),
      ...notes.map((n) => ({ type: 'NURSING_NOTE', timestamp: n.createdAt, data: n })),
      ...tasks.map((t) => ({ type: 'CARE_TASK', timestamp: t.createdAt, data: t })),
      ...medications.map((m) => ({ type: 'MEDICATION_ADMIN', timestamp: m.administeredAt || m.scheduledAt, data: m })),
      ...fluids.map((f) => ({ type: 'FLUID_RECORD', timestamp: f.recordedAt, data: f })),
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return {
      admissionNumber: admission.admissionNumber,
      patientId: admission.patientId,
      status: admission.status,
      admissionDate: admission.admissionDate,
      timeline: timelineEvents,
    };
  }
}
