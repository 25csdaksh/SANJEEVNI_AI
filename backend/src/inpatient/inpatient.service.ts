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
import { CreateWardDto } from './dto/create-ward.dto';
import { UpdateWardDto } from './dto/update-ward.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { CreateBedDto } from './dto/create-bed.dto';
import { UpdateBedDto } from './dto/update-bed.dto';
import { CreateAdmissionDto } from './dto/create-admission.dto';
import { UpdateAdmissionDto } from './dto/update-admission.dto';
import { AdmissionQueryDto } from './dto/admission-query.dto';
import { TransferAdmissionDto } from './dto/transfer-admission.dto';
import { DischargeAdmissionDto } from './dto/discharge-admission.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import {
  AdmissionStatus,
  BedStatus,
  Prisma,
  RoomType,
  WardType,
} from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class InpatientService {
  private readonly logger = new Logger(InpatientService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  // --- WARD MANAGEMENT ---
  async createWard(dto: CreateWardDto) {
    const existing = await this.prisma.ward.findUnique({
      where: { wardCode: dto.wardCode },
    });
    if (existing) {
      throw new ConflictException(`Ward code '${dto.wardCode}' already exists`);
    }

    if (dto.departmentId) {
      const dept = await this.prisma.department.findUnique({ where: { id: dto.departmentId } });
      if (!dept) throw new NotFoundException(`Department '${dto.departmentId}' not found`);
    }

    return this.prisma.ward.create({
      data: dto,
      include: { department: true },
    });
  }

  async findAllWards(query: PaginationQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.WardWhereInput = {};
    if (query.search) {
      where.OR = [
        { wardCode: { contains: query.search.trim(), mode: 'insensitive' } },
        { name: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [wards, total] = await Promise.all([
      this.prisma.ward.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: { department: true, _count: { select: { rooms: true, admissions: true } } },
      }),
      this.prisma.ward.count({ where }),
    ]);

    return formatPaginatedResponse(wards, total, page, limit);
  }

  async findOneWard(id: string) {
    const ward = await this.prisma.ward.findUnique({
      where: { id },
      include: { department: true, rooms: { include: { beds: true } } },
    });
    if (!ward) throw new NotFoundException(`Ward '${id}' not found`);
    return ward;
  }

  async updateWard(id: string, dto: UpdateWardDto) {
    await this.findOneWard(id);
    return this.prisma.ward.update({
      where: { id },
      data: dto,
      include: { department: true },
    });
  }

  // --- ROOM MANAGEMENT ---
  async createRoom(dto: CreateRoomDto) {
    await this.findOneWard(dto.wardId);

    const existing = await this.prisma.room.findUnique({
      where: {
        wardId_roomNumber: {
          wardId: dto.wardId,
          roomNumber: dto.roomNumber,
        },
      },
    });
    if (existing) {
      throw new ConflictException(`Room number '${dto.roomNumber}' already exists in this ward`);
    }

    return this.prisma.room.create({
      data: dto,
      include: { ward: true },
    });
  }

  async findAllRooms(wardId?: string, query?: PaginationQueryDto) {
    const page = query?.page || 1;
    const limit = query?.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.RoomWhereInput = {};
    if (wardId) where.wardId = wardId;
    if (query?.search) {
      where.roomNumber = { contains: query.search.trim(), mode: 'insensitive' };
    }

    const [rooms, total] = await Promise.all([
      this.prisma.room.findMany({
        where,
        skip,
        take: limit,
        orderBy: { roomNumber: 'asc' },
        include: { ward: true, beds: true },
      }),
      this.prisma.room.count({ where }),
    ]);

    return formatPaginatedResponse(rooms, total, page, limit);
  }

  async updateRoom(id: string, dto: UpdateRoomDto) {
    const room = await this.prisma.room.findUnique({ where: { id } });
    if (!room) throw new NotFoundException(`Room '${id}' not found`);

    return this.prisma.room.update({
      where: { id },
      data: dto,
      include: { ward: true },
    });
  }

  // --- BED MANAGEMENT & AVAILABLE BEDS API ---
  async createBed(dto: CreateBedDto) {
    const room = await this.prisma.room.findUnique({ where: { id: dto.roomId } });
    if (!room) throw new NotFoundException(`Room '${dto.roomId}' not found`);

    const existing = await this.prisma.bed.findUnique({
      where: {
        roomId_bedNumber: {
          roomId: dto.roomId,
          bedNumber: dto.bedNumber,
        },
      },
    });
    if (existing) {
      throw new ConflictException(`Bed number '${dto.bedNumber}' already exists in room '${room.roomNumber}'`);
    }

    return this.prisma.bed.create({
      data: dto,
      include: { room: { include: { ward: true } } },
    });
  }

  async updateBed(id: string, dto: UpdateBedDto) {
    const bed = await this.prisma.bed.findUnique({ where: { id } });
    if (!bed) throw new NotFoundException(`Bed '${id}' not found`);

    return this.prisma.bed.update({
      where: { id },
      data: dto,
      include: { room: true },
    });
  }

  async getAvailableBeds(wardId?: string, roomId?: string, wardType?: WardType, roomType?: RoomType) {
    const roomWhere: Prisma.RoomWhereInput = {
      isActive: true,
      ward: { isActive: true },
    };

    if (wardId) roomWhere.wardId = wardId;
    if (roomType) roomWhere.roomType = roomType;
    if (wardType) {
      roomWhere.ward = { isActive: true, wardType };
    }

    const where: Prisma.BedWhereInput = {
      status: BedStatus.AVAILABLE,
      isActive: true,
      room: roomWhere,
    };

    if (roomId) where.roomId = roomId;

    return this.prisma.bed.findMany({
      where,
      orderBy: [{ room: { ward: { name: 'asc' } } }, { room: { roomNumber: 'asc' } }, { bedNumber: 'asc' }],
      include: {
        room: { include: { ward: true } },
      },
    });
  }

  // --- ADMISSION & BED ALLOCATION ---
  async createAdmission(dto: CreateAdmissionDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({ where: { id: dto.patientId } });
    if (!patient) throw new NotFoundException(`Patient '${dto.patientId}' not found`);

    const doctor = await this.prisma.doctor.findUnique({ where: { id: dto.doctorId } });
    if (!doctor) throw new NotFoundException(`Doctor '${dto.doctorId}' not found`);

    const department = await this.prisma.department.findUnique({ where: { id: dto.departmentId } });
    if (!department) throw new NotFoundException(`Department '${dto.departmentId}' not found`);

    const ward = await this.prisma.ward.findUnique({ where: { id: dto.wardId } });
    if (!ward || !ward.isActive) throw new NotFoundException(`Ward '${dto.wardId}' not found or inactive`);

    const room = await this.prisma.room.findUnique({ where: { id: dto.roomId } });
    if (!room || room.wardId !== dto.wardId) {
      throw new BadRequestException(`Room '${dto.roomId}' does not belong to ward '${dto.wardId}'`);
    }

    const bed = await this.prisma.bed.findUnique({ where: { id: dto.bedId } });
    if (!bed || bed.roomId !== dto.roomId) {
      throw new BadRequestException(`Bed '${dto.bedId}' does not belong to room '${dto.roomId}'`);
    }

    // Check active admission (Active Admission Prevention Rule - 409 Conflict)
    const activeAdmission = await this.prisma.admission.findFirst({
      where: {
        patientId: dto.patientId,
        status: { in: [AdmissionStatus.ADMITTED, AdmissionStatus.TRANSFERRED, AdmissionStatus.DISCHARGE_PENDING] },
      },
    });
    if (activeAdmission) {
      throw new ConflictException(
        `Patient '${dto.patientId}' already has an active inpatient admission (${activeAdmission.admissionNumber})`,
      );
    }

    // Check Bed Status (409 Conflict)
    if (bed.status !== BedStatus.AVAILABLE) {
      throw new ConflictException(`Bed '${bed.bedNumber}' is currently '${bed.status}'. Only AVAILABLE beds can be allocated.`);
    }

    return this.prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const admissionNumber = `ADM-${year}-${randomNum}`;

      const admission = await tx.admission.create({
        data: {
          admissionNumber,
          patientId: dto.patientId,
          doctorId: dto.doctorId,
          departmentId: dto.departmentId,
          wardId: dto.wardId,
          roomId: dto.roomId,
          bedId: dto.bedId,
          admissionType: dto.admissionType || undefined,
          status: AdmissionStatus.ADMITTED,
          reason: dto.reason,
          diagnosis: dto.diagnosis,
          expectedDischargeDate: dto.expectedDischargeDate ? new Date(dto.expectedDischargeDate) : null,
          notes: dto.notes,
          createdById: currentUser.id,
        },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
          department: true,
          ward: true,
          room: true,
          bed: true,
        },
      });

      // Update Bed Status to OCCUPIED
      await tx.bed.update({
        where: { id: bed.id },
        data: { status: BedStatus.OCCUPIED },
      });

      return admission;
    });
  }

  async findAllAdmissions(query: AdmissionQueryDto, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.AdmissionWhereInput = {};

    // Resource Privacy
    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    } else if (query.patientId) {
      where.patientId = query.patientId;
    }

    if (query.status) where.status = query.status;
    if (query.doctorId) where.doctorId = query.doctorId;
    if (query.wardId) where.wardId = query.wardId;
    if (query.roomId) where.roomId = query.roomId;
    if (query.bedId) where.bedId = query.bedId;

    if (query.search) {
      where.OR = [
        { admissionNumber: { contains: query.search.trim(), mode: 'insensitive' } },
        { diagnosis: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [admissions, total] = await Promise.all([
      this.prisma.admission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { admissionDate: 'desc' },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
          department: true,
          ward: true,
          room: true,
          bed: true,
        },
      }),
      this.prisma.admission.count({ where }),
    ]);

    return formatPaginatedResponse(admissions, total, page, limit);
  }

  async findOneAdmission(id: string, currentUser: any) {
    const admission = await this.prisma.admission.findUnique({
      where: { id },
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
        doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
        department: true,
        ward: true,
        room: true,
        bed: true,
        createdBy: { select: { firstName: true, lastName: true } },
        transfers: {
          orderBy: { transferredAt: 'desc' },
          include: {
            fromBed: { include: { room: { include: { ward: true } } } },
            toBed: { include: { room: { include: { ward: true } } } },
            transferredBy: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    if (!admission) throw new NotFoundException(`Admission record '${id}' not found`);

    if (currentUser.role === RoleType.PATIENT && admission.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's inpatient record");
    }

    return admission;
  }

  async updateAdmission(id: string, dto: UpdateAdmissionDto, currentUser: any) {
    const admission = await this.findOneAdmission(id, currentUser);
    if (admission.status === AdmissionStatus.DISCHARGED || admission.status === AdmissionStatus.CANCELLED) {
      throw new BadRequestException(`Cannot update admission in '${admission.status}' status`);
    }

    if (dto.doctorId) {
      const doctor = await this.prisma.doctor.findUnique({ where: { id: dto.doctorId } });
      if (!doctor) throw new NotFoundException(`Doctor '${dto.doctorId}' not found`);
    }

    return this.prisma.admission.update({
      where: { id },
      data: {
        doctorId: dto.doctorId,
        diagnosis: dto.diagnosis,
        expectedDischargeDate: dto.expectedDischargeDate ? new Date(dto.expectedDischargeDate) : undefined,
        notes: dto.notes,
      },
      include: { doctor: { include: { user: { select: { firstName: true, lastName: true } } } } },
    });
  }

  // --- BED TRANSFER WORKFLOW ---
  async transferBed(admissionId: string, dto: TransferAdmissionDto, currentUser: any) {
    const admission = await this.findOneAdmission(admissionId, currentUser);

    if (admission.status !== AdmissionStatus.ADMITTED && admission.status !== AdmissionStatus.TRANSFERRED) {
      throw new BadRequestException(`Cannot transfer patient in '${admission.status}' status`);
    }

    const targetBed = await this.prisma.bed.findUnique({
      where: { id: dto.targetBedId },
      include: { room: true },
    });

    if (!targetBed || !targetBed.isActive) {
      throw new NotFoundException(`Target bed '${dto.targetBedId}' not found or inactive`);
    }

    if (targetBed.id === admission.bedId) {
      throw new BadRequestException('Target bed is identical to current assigned bed');
    }

    if (targetBed.status !== BedStatus.AVAILABLE) {
      throw new ConflictException(`Target bed '${targetBed.bedNumber}' is currently '${targetBed.status}'. Only AVAILABLE beds can be allocated.`);
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Release old bed to AVAILABLE
      await tx.bed.update({
        where: { id: admission.bedId },
        data: { status: BedStatus.AVAILABLE },
      });

      // 2. Occupy new bed
      await tx.bed.update({
        where: { id: targetBed.id },
        data: { status: BedStatus.OCCUPIED },
      });

      // 3. Log BedTransfer record
      const transferLog = await tx.bedTransfer.create({
        data: {
          admissionId: admission.id,
          fromBedId: admission.bedId,
          toBedId: targetBed.id,
          reason: dto.reason,
          notes: dto.notes,
          transferredById: currentUser.id,
        },
      });

      // 4. Update admission references
      const updatedAdmission = await tx.admission.update({
        where: { id: admission.id },
        data: {
          wardId: targetBed.room.wardId,
          roomId: targetBed.roomId,
          bedId: targetBed.id,
          status: AdmissionStatus.TRANSFERRED,
        },
        include: {
          ward: true,
          room: true,
          bed: true,
        },
      });

      return {
        admission: updatedAdmission,
        transfer: transferLog,
      };
    });
  }

  // --- DISCHARGE WORKFLOW ---
  async discharge(admissionId: string, dto: DischargeAdmissionDto, currentUser: any) {
    const admission = await this.findOneAdmission(admissionId, currentUser);

    if (admission.status === AdmissionStatus.DISCHARGED || admission.status === AdmissionStatus.CANCELLED) {
      throw new BadRequestException(`Admission '${admission.admissionNumber}' is already '${admission.status}'`);
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Update admission status to DISCHARGED
      const dischargedAdmission = await tx.admission.update({
        where: { id: admission.id },
        data: {
          status: AdmissionStatus.DISCHARGED,
          dischargedAt: new Date(),
          notes: admission.notes ? `${admission.notes}\nDischarge reason: ${dto.reason}` : `Discharge reason: ${dto.reason}`,
        },
      });

      // 2. Release bed to AVAILABLE
      await tx.bed.update({
        where: { id: admission.bedId },
        data: { status: BedStatus.AVAILABLE },
      });

      return dischargedAdmission;
    });
  }

  // --- CURRENT INPATIENT CENSUS LIST ---
  async getCurrentInpatients(query: PaginationQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.AdmissionWhereInput = {
      status: { in: [AdmissionStatus.ADMITTED, AdmissionStatus.TRANSFERRED, AdmissionStatus.DISCHARGE_PENDING] },
    };

    if (query.search) {
      where.OR = [
        { admissionNumber: { contains: query.search.trim(), mode: 'insensitive' } },
        { patient: { patientId: { contains: query.search.trim(), mode: 'insensitive' } } },
        { patient: { user: { firstName: { contains: query.search.trim(), mode: 'insensitive' } } } },
        { patient: { user: { lastName: { contains: query.search.trim(), mode: 'insensitive' } } } },
      ];
    }

    const [inpatients, total] = await Promise.all([
      this.prisma.admission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { admissionDate: 'desc' },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, phone: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
          department: true,
          ward: true,
          room: true,
          bed: true,
        },
      }),
      this.prisma.admission.count({ where }),
    ]);

    return formatPaginatedResponse(inpatients, total, page, limit);
  }

  async getPatientAdmissions(patientId: string, query: AdmissionQueryDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundException(`Patient record '${patientId}' not found`);

    if (currentUser.role === RoleType.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's admission history");
    }

    query.patientId = patientId;
    return this.findAllAdmissions(query, currentUser);
  }
}
