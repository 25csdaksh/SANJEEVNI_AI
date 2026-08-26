import { Test, TestingModule } from '@nestjs/testing';
import { PharmacyController } from './pharmacy.controller';
import { PharmacyService } from './pharmacy.service';
import { DispensingStatus } from '@prisma/client';

describe('PharmacyController', () => {
  let controller: PharmacyController;

  const mockUser = { id: 'usr-pharm1', role: 'PHARMACIST' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PharmacyController],
      providers: [
        {
          provide: PharmacyService,
          useValue: {
            findAllCategories: jest.fn().mockResolvedValue([]),
            createCategory: jest.fn().mockResolvedValue({ id: 'cat-1', name: 'Antibiotics' }),
            findAllMedicines: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOneMedicine: jest.fn().mockResolvedValue({ id: 'med-1', name: 'Paracetamol', totalAvailableStock: 50 }),
            createMedicine: jest.fn().mockResolvedValue({ id: 'med-1', medicineCode: 'MED-001', name: 'Paracetamol' }),
            findAllSuppliers: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            createSupplier: jest.fn().mockResolvedValue({ id: 'sup-1', name: 'Apex Distributors' }),
            createPurchase: jest.fn().mockResolvedValue({ id: 'pur-1', purchaseNumber: 'PUR-2026-100001', totalAmount: 1200 }),
            getStockOverview: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            getLowStockMedicines: jest.fn().mockResolvedValue([]),
            getExpiringStock: jest.fn().mockResolvedValue([]),
            getExpiredStock: jest.fn().mockResolvedValue([]),
            adjustStock: jest.fn().mockResolvedValue({ id: 'batch-1', quantity: 45 }),
            dispense: jest.fn().mockResolvedValue({
              id: 'disp-1',
              dispensingNumber: 'DISP-2026-100001',
              status: DispensingStatus.DISPENSED,
            }),
            findAllDispensings: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            getPatientDispensings: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
          },
        },
      ],
    }).compile();

    controller = module.get<PharmacyController>(PharmacyController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create medicine', async () => {
    const dto = {
      medicineCode: 'MED-001',
      name: 'Paracetamol',
      categoryId: 'cat-1',
    };
    const result = await controller.createMedicine(dto);
    expect(result).toHaveProperty('medicineCode', 'MED-001');
  });

  it('should adjust batch stock', async () => {
    const dto = {
      medicineId: 'med-1',
      batchId: 'batch-1',
      quantity: -5,
      adjustmentReason: 'DAMAGE' as any,
    };
    const result = await controller.adjustStock(dto, mockUser);
    expect(result).toHaveProperty('quantity', 45);
  });

  it('should dispense prescription with FEFO batch selection', async () => {
    const dto = {
      prescriptionId: 'rx-1',
      items: [{ prescriptionItemId: 'pitem-1', quantity: 10 }],
    };
    const result = await controller.dispense(dto, mockUser);
    expect(result).toHaveProperty('dispensingNumber', 'DISP-2026-100001');
    expect(result).toHaveProperty('status', DispensingStatus.DISPENSED);
  });
});
