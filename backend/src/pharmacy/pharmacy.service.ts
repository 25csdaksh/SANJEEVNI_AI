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
import { CreateMedicineCategoryDto } from './dto/create-medicine-category.dto';
import { UpdateMedicineCategoryDto } from './dto/update-medicine-category.dto';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { MedicineQueryDto } from './dto/medicine-query.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { StockAdjustmentDto, StockAdjustmentReason } from './dto/stock-adjustment.dto';
import { DispensePrescriptionDto } from './dto/dispense-prescription.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import {
  DispensingStatus,
  PrescriptionStatus,
  Prisma,
  PurchaseStatus,
  StockTransactionType,
} from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class PharmacyService {
  private readonly logger = new Logger(PharmacyService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  // --- MEDICINE CATEGORIES ---
  async createCategory(dto: CreateMedicineCategoryDto) {
    const existing = await this.prisma.medicineCategory.findUnique({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException(`Medicine category '${dto.name}' already exists`);
    }
    return this.prisma.medicineCategory.create({ data: dto });
  }

  async findAllCategories() {
    return this.prisma.medicineCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { medicines: true } } },
    });
  }

  async findOneCategory(id: string) {
    const category = await this.prisma.medicineCategory.findUnique({
      where: { id },
    });
    if (!category) {
      throw new NotFoundException(`Medicine category '${id}' not found`);
    }
    return category;
  }

  async updateCategory(id: string, dto: UpdateMedicineCategoryDto) {
    await this.findOneCategory(id);
    return this.prisma.medicineCategory.update({
      where: { id },
      data: dto,
    });
  }

  // --- MEDICINE MASTER ---
  async createMedicine(dto: CreateMedicineDto) {
    const existing = await this.prisma.medicine.findUnique({
      where: { medicineCode: dto.medicineCode },
    });
    if (existing) {
      throw new ConflictException(`Medicine code '${dto.medicineCode}' already exists`);
    }

    await this.findOneCategory(dto.categoryId);

    return this.prisma.medicine.create({
      data: dto,
      include: { category: true },
    });
  }

  async findAllMedicines(query: MedicineQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.MedicineWhereInput = {};
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.manufacturer) where.manufacturer = { contains: query.manufacturer, mode: 'insensitive' };
    if (query.isActive !== undefined) where.isActive = query.isActive;

    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { medicineCode: { contains: searchTerm, mode: 'insensitive' } },
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { genericName: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const [medicines, total] = await Promise.all([
      this.prisma.medicine.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          category: true,
          batches: {
            where: { expiryDate: { gt: new Date() } },
            select: { quantity: true, reservedQuantity: true },
          },
        },
      }),
      this.prisma.medicine.count({ where }),
    ]);

    // Attach calculated total available quantity
    const formatted = medicines.map((m) => {
      const totalAvailable = m.batches.reduce(
        (acc, b) => acc + (b.quantity - b.reservedQuantity),
        0,
      );
      return {
        ...m,
        totalAvailableStock: totalAvailable,
        isLowStock: totalAvailable <= m.reorderLevel,
      };
    });

    return formatPaginatedResponse(formatted, total, page, limit);
  }

  async findOneMedicine(id: string) {
    const medicine = await this.prisma.medicine.findUnique({
      where: { id },
      include: {
        category: true,
        batches: {
          orderBy: { expiryDate: 'asc' },
        },
      },
    });
    if (!medicine) {
      throw new NotFoundException(`Medicine '${id}' not found`);
    }

    const totalAvailable = medicine.batches
      .filter((b) => b.expiryDate > new Date())
      .reduce((acc, b) => acc + (b.quantity - b.reservedQuantity), 0);

    return {
      ...medicine,
      totalAvailableStock: totalAvailable,
      isLowStock: totalAvailable <= medicine.reorderLevel,
    };
  }

  async updateMedicine(id: string, dto: UpdateMedicineDto) {
    await this.findOneMedicine(id);
    if (dto.categoryId) {
      await this.findOneCategory(dto.categoryId);
    }

    return this.prisma.medicine.update({
      where: { id },
      data: dto,
      include: { category: true },
    });
  }

  // --- SUPPLIER MANAGEMENT ---
  async createSupplier(dto: CreateSupplierDto) {
    const existing = await this.prisma.supplier.findUnique({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException(`Supplier '${dto.name}' already exists`);
    }
    return this.prisma.supplier.create({ data: dto });
  }

  async findAllSuppliers(query: PaginationQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.SupplierWhereInput = {};
    if (query.search) {
      where.OR = [
        { name: { contains: query.search.trim(), mode: 'insensitive' } },
        { contactPerson: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [suppliers, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.supplier.count({ where }),
    ]);

    return formatPaginatedResponse(suppliers, total, page, limit);
  }

  async updateSupplier(id: string, dto: UpdateSupplierDto) {
    const supplier = await this.prisma.supplier.findUnique({ where: { id } });
    if (!supplier) throw new NotFoundException(`Supplier '${id}' not found`);

    return this.prisma.supplier.update({
      where: { id },
      data: dto,
    });
  }

  // --- STOCK PURCHASES & RECEIVING ---
  async createPurchase(dto: CreatePurchaseDto, currentUser: any) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: dto.supplierId },
    });
    if (!supplier || !supplier.isActive) {
      throw new NotFoundException(`Supplier '${dto.supplierId}' not found or inactive`);
    }

    let totalAmount = 0;
    dto.items.forEach((i) => {
      totalAmount += i.quantity * i.purchasePrice;
    });

    return this.prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const purchaseNumber = `PUR-${year}-${randomNum}`;

      const purchase = await tx.purchase.create({
        data: {
          purchaseNumber,
          supplierId: dto.supplierId,
          totalAmount,
          notes: dto.notes,
          status: PurchaseStatus.RECEIVED,
          items: {
            create: dto.items.map((item) => ({
              medicineId: item.medicineId,
              batchNumber: item.batchNumber,
              expiryDate: new Date(item.expiryDate),
              quantity: item.quantity,
              purchasePrice: item.purchasePrice,
              sellingPrice: item.sellingPrice,
            })),
          },
        },
        include: { supplier: true, items: { include: { medicine: true } } },
      });

      // Increase Batch Stock & Log Stock Transactions
      for (const item of dto.items) {
        const batch = await tx.medicineBatch.upsert({
          where: {
            medicineId_batchNumber: {
              medicineId: item.medicineId,
              batchNumber: item.batchNumber,
            },
          },
          create: {
            medicineId: item.medicineId,
            batchNumber: item.batchNumber,
            expiryDate: new Date(item.expiryDate),
            purchasePrice: item.purchasePrice,
            sellingPrice: item.sellingPrice,
            quantity: item.quantity,
          },
          update: {
            quantity: { increment: item.quantity },
            purchasePrice: item.purchasePrice,
            sellingPrice: item.sellingPrice,
            expiryDate: new Date(item.expiryDate),
          },
        });

        await tx.stockTransaction.create({
          data: {
            medicineId: item.medicineId,
            batchId: batch.id,
            type: StockTransactionType.PURCHASE,
            quantity: item.quantity,
            referenceType: 'PURCHASE',
            referenceId: purchase.id,
            performedById: currentUser.id,
            notes: `Purchase received: ${purchase.purchaseNumber}`,
          },
        });
      }

      return purchase;
    });
  }

  // --- STOCK & EXPIRY QUERIES ---
  async getStockOverview(query: PaginationQueryDto) {
    return this.findAllMedicines(query);
  }

  async getLowStockMedicines() {
    const medicines = await this.prisma.medicine.findMany({
      where: { isActive: true },
      include: {
        category: true,
        batches: {
          where: { expiryDate: { gt: new Date() } },
        },
      },
    });

    const lowStockList = medicines
      .map((m) => {
        const available = m.batches.reduce((acc, b) => acc + (b.quantity - b.reservedQuantity), 0);
        return {
          ...m,
          totalAvailableStock: available,
          isLowStock: available <= m.reorderLevel,
        };
      })
      .filter((m) => m.isLowStock);

    return lowStockList;
  }

  async getExpiringStock(daysThreshold: number = 30) {
    const now = new Date();
    const threshold = new Date();
    threshold.setDate(threshold.getDate() + daysThreshold);

    return this.prisma.medicineBatch.findMany({
      where: {
        expiryDate: { gte: now, lte: threshold },
        quantity: { gt: 0 },
      },
      orderBy: { expiryDate: 'asc' },
      include: { medicine: { include: { category: true } } },
    });
  }

  async getExpiredStock() {
    const now = new Date();
    return this.prisma.medicineBatch.findMany({
      where: {
        expiryDate: { lt: now },
        quantity: { gt: 0 },
      },
      orderBy: { expiryDate: 'asc' },
      include: { medicine: { include: { category: true } } },
    });
  }

  // --- STOCK ADJUSTMENTS ---
  async adjustStock(dto: StockAdjustmentDto, currentUser: any) {
    const batch = await this.prisma.medicineBatch.findUnique({
      where: { id: dto.batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Medicine batch '${dto.batchId}' not found`);
    }

    if (batch.medicineId !== dto.medicineId) {
      throw new BadRequestException('Medicine ID mismatch for specified batch');
    }

    const newQuantity = batch.quantity + dto.quantity;
    if (newQuantity < 0) {
      throw new ConflictException(`Insufficient stock in batch '${batch.batchNumber}'. Current: ${batch.quantity}, Change: ${dto.quantity}`);
    }

    const transType = dto.adjustmentReason === StockAdjustmentReason.EXPIRY ? StockTransactionType.EXPIRED : StockTransactionType.ADJUSTMENT;

    return this.prisma.$transaction(async (tx) => {
      const updatedBatch = await tx.medicineBatch.update({
        where: { id: dto.batchId },
        data: { quantity: newQuantity },
      });

      await tx.stockTransaction.create({
        data: {
          medicineId: dto.medicineId,
          batchId: dto.batchId,
          type: transType,
          quantity: dto.quantity,
          referenceType: 'ADJUSTMENT',
          performedById: currentUser.id,
          notes: `Reason: ${dto.adjustmentReason}. ${dto.notes || ''}`,
        },
      });

      return updatedBatch;
    });
  }

  // --- PRESCRIPTION DISPENSING & FEFO DEDUCTION ---
  async dispense(dto: DispensePrescriptionDto, currentUser: any) {
    const prescription = await this.prisma.prescription.findUnique({
      where: { id: dto.prescriptionId },
      include: {
        items: true,
        patient: { include: { user: true } },
        doctor: true,
      },
    });

    if (!prescription) {
      throw new NotFoundException(`Prescription '${dto.prescriptionId}' not found`);
    }

    if (prescription.status !== PrescriptionStatus.ACTIVE) {
      throw new BadRequestException(`Prescription '${prescription.prescriptionNumber}' is not ACTIVE. Current status: ${prescription.status}`);
    }

    // Process Dispensing in Prisma Transaction using FEFO
    const dispensingResult = await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const year = now.getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const dispensingNumber = `DISP-${year}-${randomNum}`;

      const dispensingItemsData: any[] = [];

      for (const itemDto of dto.items) {
        const pItem = prescription.items.find((i) => i.id === itemDto.prescriptionItemId);
        if (!pItem) {
          throw new BadRequestException(`Prescription item '${itemDto.prescriptionItemId}' not found in prescription '${prescription.prescriptionNumber}'`);
        }

        // Find medicine record by ID or Name
        let medicine = await tx.medicine.findFirst({
          where: {
            OR: [
              { id: pItem.medicineId || undefined },
              { name: { equals: pItem.medicineName, mode: 'insensitive' } },
            ],
            isActive: true,
          },
        });

        if (!medicine) {
          throw new NotFoundException(`Medicine '${pItem.medicineName}' not found in Pharmacy Master Catalog`);
        }

        // FEFO Selection: Find unexpired batches ordered by expiryDate ASC
        const batches = await tx.medicineBatch.findMany({
          where: {
            medicineId: medicine.id,
            expiryDate: { gt: now },
            quantity: { gt: 0 },
          },
          orderBy: { expiryDate: 'asc' },
        });

        const totalAvailable = batches.reduce((acc, b) => acc + (b.quantity - b.reservedQuantity), 0);
        if (totalAvailable < itemDto.quantity) {
          throw new ConflictException(
            `Insufficient unexpired stock for '${medicine.name}'. Requested: ${itemDto.quantity}, Available: ${totalAvailable}`,
          );
        }

        // Deduct from batches using FEFO
        let remainingToDispense = itemDto.quantity;
        for (const batch of batches) {
          if (remainingToDispense <= 0) break;

          const availableInBatch = batch.quantity - batch.reservedQuantity;
          if (availableInBatch <= 0) continue;

          const deductAmount = Math.min(availableInBatch, remainingToDispense);

          // Update batch quantity
          await tx.medicineBatch.update({
            where: { id: batch.id },
            data: { quantity: { decrement: deductAmount } },
          });

          // Log DISPENSE stock transaction
          await tx.stockTransaction.create({
            data: {
              medicineId: medicine.id,
              batchId: batch.id,
              type: StockTransactionType.DISPENSE,
              quantity: -deductAmount,
              referenceType: 'DISPENSING',
              performedById: currentUser.id,
              notes: `Dispensed for Prescription ${prescription.prescriptionNumber}`,
            },
          });

          dispensingItemsData.push({
            prescriptionItemId: pItem.id,
            medicineId: medicine.id,
            batchId: batch.id,
            quantity: deductAmount,
            unitPrice: batch.sellingPrice,
            totalPrice: deductAmount * batch.sellingPrice,
          });

          remainingToDispense -= deductAmount;
        }
      }

      // Create Dispensing Record
      const dispensing = await tx.dispensing.create({
        data: {
          dispensingNumber,
          prescriptionId: prescription.id,
          patientId: prescription.patientId,
          dispensedById: currentUser.id,
          status: DispensingStatus.DISPENSED,
          items: {
            create: dispensingItemsData,
          },
        },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true } } } },
          items: { include: { medicine: true, batch: true } },
        },
      });

      // Update Prescription Status to COMPLETED
      await tx.prescription.update({
        where: { id: prescription.id },
        data: { status: PrescriptionStatus.COMPLETED },
      });

      return dispensing;
    });

    // Queue BullMQ notification
    try {
      await this.notificationQueue.add('sendWelcomeEmail', {
        type: 'PrescriptionDispensed',
        dispensingNumber: dispensingResult.dispensingNumber,
        email: prescription.patient.user.email,
      });
    } catch (e) {
      this.logger.warn(`Failed to queue notification: ${e.message}`);
    }

    return dispensingResult;
  }

  async findAllDispensings(query: PaginationQueryDto, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.DispensingWhereInput = {};

    // Resource Privacy
    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    }

    if (query.search) {
      where.OR = [
        { dispensingNumber: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [dispensings, total] = await Promise.all([
      this.prisma.dispensing.findMany({
        where,
        skip,
        take: limit,
        orderBy: { dispensedAt: 'desc' },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          dispensedBy: { select: { firstName: true, lastName: true } },
          prescription: { select: { prescriptionNumber: true } },
          items: { include: { medicine: true, batch: true } },
        },
      }),
      this.prisma.dispensing.count({ where }),
    ]);

    return formatPaginatedResponse(dispensings, total, page, limit);
  }

  async getPatientDispensings(patientId: string, query: PaginationQueryDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundException(`Patient record '${patientId}' not found`);

    if (currentUser.role === RoleType.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's pharmacy history");
    }

    query.search = patientId;
    return this.findAllDispensings(query, currentUser);
  }
}
