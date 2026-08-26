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
import { CreateLabCategoryDto } from './dto/create-lab-category.dto';
import { UpdateLabCategoryDto } from './dto/update-lab-category.dto';
import { CreateLabTestDto } from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';
import { LabTestQueryDto } from './dto/lab-test-query.dto';
import { CreateLabOrderDto } from './dto/create-lab-order.dto';
import { LabOrderQueryDto } from './dto/lab-order-query.dto';
import { CollectSampleDto } from './dto/collect-sample.dto';
import { EnterLabResultDto } from './dto/enter-lab-result.dto';
import { CancelLabOrderDto } from './dto/cancel-lab-order.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import { LabItemStatus, LabOrderStatus, Prisma } from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';

@Injectable()
export class LaboratoryService {
  private readonly logger = new Logger(LaboratoryService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  // --- LAB TEST CATEGORY MASTER ---
  async createCategory(dto: CreateLabCategoryDto) {
    const existing = await this.prisma.labTestCategory.findUnique({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException(`Category '${dto.name}' already exists`);
    }
    return this.prisma.labTestCategory.create({ data: dto });
  }

  async findAllCategories() {
    return this.prisma.labTestCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { tests: true } } },
    });
  }

  async findOneCategory(id: string) {
    const category = await this.prisma.labTestCategory.findUnique({
      where: { id },
      include: { tests: true },
    });
    if (!category) {
      throw new NotFoundException(`Lab test category '${id}' not found`);
    }
    return category;
  }

  async updateCategory(id: string, dto: UpdateLabCategoryDto) {
    await this.findOneCategory(id);
    return this.prisma.labTestCategory.update({
      where: { id },
      data: dto,
    });
  }

  async toggleCategoryStatus(id: string, isActive: boolean) {
    await this.findOneCategory(id);
    return this.prisma.labTestCategory.update({
      where: { id },
      data: { isActive },
    });
  }

  // --- LAB TEST MASTER ---
  async createTest(dto: CreateLabTestDto) {
    const existingCode = await this.prisma.labTest.findUnique({
      where: { testCode: dto.testCode },
    });
    if (existingCode) {
      throw new ConflictException(`Test code '${dto.testCode}' already exists`);
    }

    const category = await this.prisma.labTestCategory.findUnique({
      where: { id: dto.categoryId },
    });
    if (!category) {
      throw new NotFoundException(`Category '${dto.categoryId}' not found`);
    }

    return this.prisma.labTest.create({
      data: dto,
      include: { category: true },
    });
  }

  async findAllTests(query: LabTestQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.LabTestWhereInput = {};
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.isActive !== undefined) where.isActive = query.isActive;

    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { testCode: { contains: searchTerm, mode: 'insensitive' } },
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { description: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const [tests, total] = await Promise.all([
      this.prisma.labTest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: { category: true },
      }),
      this.prisma.labTest.count({ where }),
    ]);

    return formatPaginatedResponse(tests, total, page, limit);
  }

  async findOneTest(id: string) {
    const test = await this.prisma.labTest.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!test) {
      throw new NotFoundException(`Lab test '${id}' not found`);
    }
    return test;
  }

  async updateTest(id: string, dto: UpdateLabTestDto) {
    await this.findOneTest(id);
    return this.prisma.labTest.update({
      where: { id },
      data: dto,
      include: { category: true },
    });
  }

  async toggleTestStatus(id: string, isActive: boolean) {
    await this.findOneTest(id);
    return this.prisma.labTest.update({
      where: { id },
      data: { isActive },
      include: { category: true },
    });
  }

  // --- LAB ORDERS & CLINICAL WORKFLOW ---
  async createOrder(dto: CreateLabOrderDto, currentUser: any) {
    // 1. Verify medical record integrity
    const medicalRecord = await this.prisma.medicalRecord.findUnique({
      where: { id: dto.medicalRecordId },
      include: { patient: { include: { user: true } }, doctor: { include: { user: true } } },
    });

    if (!medicalRecord) {
      throw new NotFoundException(`Medical record '${dto.medicalRecordId}' not found`);
    }

    if (medicalRecord.patientId !== dto.patientId) {
      throw new BadRequestException('Patient ID mismatch between Medical Record and Lab Order DTO');
    }
    if (medicalRecord.doctorId !== dto.doctorId) {
      throw new BadRequestException('Doctor ID mismatch between Medical Record and Lab Order DTO');
    }
    if (medicalRecord.appointmentId !== dto.appointmentId) {
      throw new BadRequestException('Appointment ID mismatch between Medical Record and Lab Order DTO');
    }

    // Doctor authorization check
    if (currentUser.role === RoleType.DOCTOR && medicalRecord.doctor.userId !== currentUser.id) {
      throw new ForbiddenException('Access denied: You are not the assigned doctor for this medical record');
    }

    // 2. Validate tests exist & prevent duplicates
    const testIds = dto.tests.map((t) => t.labTestId);
    const uniqueTestIds = Array.from(new Set(testIds));
    if (uniqueTestIds.length !== testIds.length) {
      throw new BadRequestException('Duplicate tests inside the same lab order are not permitted');
    }

    const labTests = await this.prisma.labTest.findMany({
      where: { id: { in: uniqueTestIds }, isActive: true },
    });

    if (labTests.length !== uniqueTestIds.length) {
      throw new BadRequestException('One or more requested lab tests are invalid or inactive');
    }

    // 3. Create LabOrder & LabOrderItems in transaction
    const order = await this.prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const orderNumber = `LAB-${year}-${randomNum}`;

      return tx.labOrder.create({
        data: {
          orderNumber,
          patientId: dto.patientId,
          doctorId: dto.doctorId,
          appointmentId: dto.appointmentId,
          medicalRecordId: dto.medicalRecordId,
          priority: dto.priority,
          clinicalNotes: dto.clinicalNotes,
          status: LabOrderStatus.ORDERED,
          items: {
            create: labTests.map((test) => ({
              labTestId: test.id,
              sampleType: test.sampleType,
              status: LabItemStatus.ORDERED,
            })),
          },
        },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } }, department: true } },
          items: { include: { labTest: true, result: true } },
        },
      });
    });

    // 4. Queue notification event
    try {
      await this.notificationQueue.add('sendWelcomeEmail', {
        type: 'LabOrderCreated',
        orderNumber: order.orderNumber,
        email: order.patient.user.email,
      });
    } catch (e) {
      this.logger.warn(`Failed to queue notification: ${e.message}`);
    }

    return order;
  }

  async findAllOrders(query: LabOrderQueryDto, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.LabOrderWhereInput = {};

    // Resource privacy enforcement
    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    } else if (currentUser.role === RoleType.DOCTOR) {
      where.doctor = { userId: currentUser.id };
    }

    if (query.patientId) where.patientId = query.patientId;
    if (query.doctorId) where.doctorId = query.doctorId;
    if (query.appointmentId) where.appointmentId = query.appointmentId;
    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;

    if (query.dateFrom || query.dateTo) {
      where.orderedAt = {};
      if (query.dateFrom) where.orderedAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.orderedAt.lte = new Date(query.dateTo);
    }

    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { orderNumber: { contains: searchTerm, mode: 'insensitive' } },
        { clinicalNotes: { contains: searchTerm, mode: 'insensitive' } },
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

    const sortBy = query.sortBy || 'orderedAt';
    const sortOrder = query.sortOrder || 'desc';

    const [orders, total] = await Promise.all([
      this.prisma.labOrder.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          doctor: { include: { user: { select: { firstName: true, lastName: true } }, department: true } },
          items: {
            include: {
              labTest: true,
              result: currentUser.role === RoleType.RECEPTIONIST ? false : true,
            },
          },
        },
      }),
      this.prisma.labOrder.count({ where }),
    ]);

    // Receptionist Privacy: Omit detailed lab result values for Receptionist role
    if (currentUser.role === RoleType.RECEPTIONIST) {
      orders.forEach((order) => {
        order.items.forEach((item) => {
          delete (item as any).result;
        });
      });
    }

    return formatPaginatedResponse(orders, total, page, limit);
  }

  async getPatientOrders(patientId: string, query: LabOrderQueryDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) {
      throw new NotFoundException(`Patient record '${patientId}' not found`);
    }

    // Privacy Check
    if (currentUser.role === RoleType.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's lab orders");
    }

    query.patientId = patientId;
    return this.findAllOrders(query, currentUser);
  }

  async findOneOrder(id: string, currentUser: any) {
    const order = await this.prisma.labOrder.findUnique({
      where: { id },
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
        doctor: { include: { user: { select: { firstName: true, lastName: true, email: true } }, department: true } },
        appointment: { select: { appointmentNumber: true, scheduledStart: true } },
        medicalRecord: { select: { recordNumber: true, chiefComplaint: true, diagnosisSummary: true } },
        items: { include: { labTest: true, result: true } },
      },
    });

    if (!order) {
      throw new NotFoundException(`Lab order '${id}' not found`);
    }

    // Privacy Checks
    if (currentUser.role === RoleType.PATIENT && order.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's lab order");
    }
    if (currentUser.role === RoleType.DOCTOR && order.doctor.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another doctor's lab order");
    }

    // Receptionist Privacy: Strip detailed result data
    if (currentUser.role === RoleType.RECEPTIONIST) {
      order.items.forEach((item) => {
        delete (item as any).result;
      });
    }

    return order;
  }

  async collectSample(orderId: string, itemId: string, dto: CollectSampleDto, currentUser: any) {
    const order = await this.findOneOrder(orderId, currentUser);

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundException(`Lab order item '${itemId}' not found inside order '${orderId}'`);
    }

    if (item.status !== LabItemStatus.ORDERED) {
      throw new BadRequestException(`Cannot collect sample for item in '${item.status}' status`);
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedItem = await tx.labOrderItem.update({
        where: { id: itemId },
        data: {
          status: LabItemStatus.SAMPLE_COLLECTED,
          sampleType: dto.sampleType || item.sampleType,
          sampleCollectedAt: new Date(),
          collectedById: currentUser.id,
          collectionNotes: dto.collectionNotes,
        },
        include: { labTest: true },
      });

      // Update Order Status to SAMPLE_COLLECTED / PROCESSING
      await tx.labOrder.update({
        where: { id: orderId },
        data: { status: LabOrderStatus.SAMPLE_COLLECTED },
      });

      return updatedItem;
    });
  }

  async enterResult(orderId: string, itemId: string, dto: EnterLabResultDto, currentUser: any) {
    const order = await this.findOneOrder(orderId, currentUser);

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundException(`Lab order item '${itemId}' not found inside order '${orderId}'`);
    }

    if (item.status === LabItemStatus.VERIFIED) {
      throw new BadRequestException('Cannot modify results for an item that is already VERIFIED');
    }

    return this.prisma.$transaction(async (tx) => {
      const result = await tx.labResult.upsert({
        where: { labOrderItemId: itemId },
        create: {
          labOrderItemId: itemId,
          resultValue: dto.resultValue,
          unit: dto.unit,
          referenceRange: dto.referenceRange,
          interpretation: dto.interpretation,
          remarks: dto.remarks,
        },
        update: {
          resultValue: dto.resultValue,
          unit: dto.unit,
          referenceRange: dto.referenceRange,
          interpretation: dto.interpretation,
          remarks: dto.remarks,
        },
      });

      await tx.labOrderItem.update({
        where: { id: itemId },
        data: {
          status: LabItemStatus.RESULT_ENTERED,
          resultEnteredAt: new Date(),
          resultEnteredById: currentUser.id,
        },
      });

      await tx.labOrder.update({
        where: { id: orderId },
        data: { status: LabOrderStatus.PROCESSING },
      });

      return result;
    });
  }

  async verifyResult(orderId: string, itemId: string, currentUser: any) {
    const order = await this.findOneOrder(orderId, currentUser);

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundException(`Lab order item '${itemId}' not found inside order '${orderId}'`);
    }

    if (item.status !== LabItemStatus.RESULT_ENTERED) {
      throw new BadRequestException(`Only items in 'RESULT_ENTERED' status can be verified. Current status: ${item.status}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();

      await tx.labResult.update({
        where: { labOrderItemId: itemId },
        data: {
          verifiedById: currentUser.id,
          verifiedAt: now,
        },
      });

      const updatedItem = await tx.labOrderItem.update({
        where: { id: itemId },
        data: {
          status: LabItemStatus.VERIFIED,
          resultVerifiedAt: now,
          resultVerifiedById: currentUser.id,
        },
        include: { labTest: true, result: true },
      });

      // Auto Completion Logic: Check all items in order
      const allItems = await tx.labOrderItem.findMany({ where: { labOrderId: orderId } });
      const verifiedCount = allItems.filter((i) => i.status === LabItemStatus.VERIFIED).length;

      let newOrderStatus: LabOrderStatus = LabOrderStatus.PROCESSING;
      if (verifiedCount === allItems.length) {
        newOrderStatus = LabOrderStatus.COMPLETED;
      } else if (verifiedCount > 0) {
        newOrderStatus = LabOrderStatus.PARTIALLY_COMPLETED;
      }

      await tx.labOrder.update({
        where: { id: orderId },
        data: { status: newOrderStatus },
      });

      return updatedItem;
    });
  }

  async cancelOrder(id: string, dto: CancelLabOrderDto, currentUser: any) {
    const order = await this.findOneOrder(id, currentUser);

    if (currentUser.role === RoleType.PATIENT) {
      throw new ForbiddenException('Access denied: Patients cannot cancel lab orders');
    }

    if (order.status === LabOrderStatus.COMPLETED) {
      throw new BadRequestException('Completed lab orders cannot be cancelled');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.labOrderItem.updateMany({
        where: { labOrderId: id },
        data: { status: LabItemStatus.CANCELLED },
      });

      return tx.labOrder.update({
        where: { id },
        data: {
          status: LabOrderStatus.CANCELLED,
          cancellationReason: dto.cancellationReason,
        },
        include: { items: { include: { labTest: true } } },
      });
    });
  }
}
