import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientQueryDto } from './dto/patient-query.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import { Prisma } from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PatientQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.PatientWhereInput = {};

    if (query.gender) {
      where.gender = query.gender;
    }

    if (query.bloodGroup) {
      where.bloodGroup = query.bloodGroup;
    }

    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { patientId: { contains: searchTerm, mode: 'insensitive' } },
        { phone: { contains: searchTerm, mode: 'insensitive' } },
        {
          user: {
            OR: [
              { firstName: { contains: searchTerm, mode: 'insensitive' } },
              { lastName: { contains: searchTerm, mode: 'insensitive' } },
              { email: { contains: searchTerm, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';

    const [patients, total] = await Promise.all([
      this.prisma.patient.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              isActive: true,
            },
          },
        },
      }),
      this.prisma.patient.count({ where }),
    ]);

    return formatPaginatedResponse(patients, total, page, limit);
  }

  async findOne(id: string, currentUser?: any) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            isActive: true,
          },
        },
      },
    });

    if (!patient) {
      throw new NotFoundException(`Patient record '${id}' not found`);
    }

    // Resource-level privacy check for PATIENT role
    if (
      currentUser &&
      currentUser.role === RoleType.PATIENT &&
      patient.userId !== currentUser.id
    ) {
      throw new ForbiddenException("Access denied: Patients cannot access other patients' records");
    }

    return patient;
  }

  async create(dto: CreatePatientDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException(`User with email '${dto.email}' already exists`);
    }

    const patientRole = await this.prisma.role.findUnique({
      where: { name: 'PATIENT' },
    });

    if (!patientRole) {
      throw new BadRequestException('PATIENT role not configured');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const patientId = `PAT-${Math.floor(100000 + Math.random() * 900000)}`;
    const dob = dto.dob ? new Date(dto.dob) : null;

    const user = await this.prisma.user.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        roleId: patientRole.id,
        patient: {
          create: {
            patientId,
            dob,
            gender: dto.gender,
            bloodGroup: dto.bloodGroup,
            phone: dto.phone,
            emergencyContact: dto.emergencyContact,
            address: dto.address,
          },
        },
      },
      include: {
        patient: true,
      },
    });

    return user.patient;
  }

  async update(id: string, dto: UpdatePatientDto, currentUser?: any) {
    const patient = await this.findOne(id, currentUser);

    const dob = dto.dob ? new Date(dto.dob) : patient.dob;

    return this.prisma.patient.update({
      where: { id },
      data: {
        dob,
        gender: dto.gender,
        bloodGroup: dto.bloodGroup,
        phone: dto.phone,
        emergencyContact: dto.emergencyContact,
        address: dto.address,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  }

  async updateStatus(id: string, isActive: boolean) {
    const patient = await this.findOne(id);

    return this.prisma.user.update({
      where: { id: patient.userId },
      data: { isActive },
      select: {
        id: true,
        email: true,
        isActive: true,
      },
    });
  }
}
