import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { UpdateDoctorDto } from './dto/update-doctor.dto';
import { UpdateDoctorStatusDto } from './dto/update-doctor-status.dto';
import { DoctorQueryDto } from './dto/doctor-query.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import { Prisma } from '@prisma/client';

@Injectable()
export class DoctorsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: DoctorQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.DoctorWhereInput = {};

    if (query.departmentId) {
      where.departmentId = query.departmentId;
    }

    if (query.availabilityStatus) {
      where.availabilityStatus = query.availabilityStatus;
    }

    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { specialization: { contains: searchTerm, mode: 'insensitive' } },
        { doctorId: { contains: searchTerm, mode: 'insensitive' } },
        { licenseNumber: { contains: searchTerm, mode: 'insensitive' } },
        {
          user: {
            OR: [
              { firstName: { contains: searchTerm, mode: 'insensitive' } },
              { lastName: { contains: searchTerm, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';

    const [doctors, total] = await Promise.all([
      this.prisma.doctor.findMany({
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
          department: true,
        },
      }),
      this.prisma.doctor.count({ where }),
    ]);

    return formatPaginatedResponse(doctors, total, page, limit);
  }

  async findOne(id: string) {
    const doctor = await this.prisma.doctor.findUnique({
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
        department: true,
      },
    });

    if (!doctor) {
      throw new NotFoundException(`Doctor record '${id}' not found`);
    }

    return doctor;
  }

  async create(dto: CreateDoctorDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException(`User with email '${dto.email}' already exists`);
    }

    const doctorRole = await this.prisma.role.findUnique({
      where: { name: 'DOCTOR' },
    });

    if (!doctorRole) {
      throw new BadRequestException('DOCTOR role not configured');
    }

    if (dto.departmentId) {
      const dept = await this.prisma.department.findUnique({
        where: { id: dto.departmentId },
      });
      if (!dept) {
        throw new NotFoundException(`Department '${dto.departmentId}' not found`);
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const doctorId = `DOC-${Math.floor(100000 + Math.random() * 900000)}`;

    const user = await this.prisma.user.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        roleId: doctorRole.id,
        doctor: {
          create: {
            doctorId,
            specialization: dto.specialization,
            departmentId: dto.departmentId,
            licenseNumber: dto.licenseNumber,
          },
        },
      },
      include: {
        doctor: {
          include: { department: true },
        },
      },
    });

    return user.doctor;
  }

  async update(id: string, dto: UpdateDoctorDto) {
    await this.findOne(id);

    if (dto.departmentId) {
      const dept = await this.prisma.department.findUnique({
        where: { id: dto.departmentId },
      });
      if (!dept) {
        throw new NotFoundException(`Department '${dto.departmentId}' not found`);
      }
    }

    return this.prisma.doctor.update({
      where: { id },
      data: dto,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        department: true,
      },
    });
  }

  async updateStatus(id: string, dto: UpdateDoctorStatusDto) {
    await this.findOne(id);

    return this.prisma.doctor.update({
      where: { id },
      data: { availabilityStatus: dto.availabilityStatus },
    });
  }
}
