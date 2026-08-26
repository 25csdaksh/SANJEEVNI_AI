import { Test, TestingModule } from '@nestjs/testing';
import { LaboratoryController } from './laboratory.controller';
import { LaboratoryService } from './laboratory.service';
import { LabItemStatus, LabOrderStatus, LabPriority, SampleType } from '@prisma/client';

describe('LaboratoryController', () => {
  let controller: LaboratoryController;

  const mockUser = { id: 'usr-doc1', role: 'DOCTOR' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LaboratoryController],
      providers: [
        {
          provide: LaboratoryService,
          useValue: {
            findAllCategories: jest.fn().mockResolvedValue([]),
            createCategory: jest.fn().mockResolvedValue({ id: 'cat-1', name: 'Hematology' }),
            findAllTests: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            createTest: jest.fn().mockResolvedValue({ id: 'test-1', testCode: 'CBC-001', name: 'CBC' }),
            createOrder: jest.fn().mockResolvedValue({
              id: 'ord-1',
              orderNumber: 'LAB-2026-100001',
              status: LabOrderStatus.ORDERED,
              items: [{ id: 'item-1', status: LabItemStatus.ORDERED }],
            }),
            findAllOrders: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOneOrder: jest.fn().mockResolvedValue({
              id: 'ord-1',
              orderNumber: 'LAB-2026-100001',
              status: LabOrderStatus.ORDERED,
              items: [],
            }),
            collectSample: jest.fn().mockResolvedValue({ id: 'item-1', status: LabItemStatus.SAMPLE_COLLECTED }),
            enterResult: jest.fn().mockResolvedValue({ id: 'res-1', resultValue: '14.2' }),
            verifyResult: jest.fn().mockResolvedValue({ id: 'item-1', status: LabItemStatus.VERIFIED }),
            cancelOrder: jest.fn().mockResolvedValue({ id: 'ord-1', status: LabOrderStatus.CANCELLED }),
          },
        },
      ],
    }).compile();

    controller = module.get<LaboratoryController>(LaboratoryController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create lab order', async () => {
    const dto = {
      patientId: 'pat-1',
      doctorId: 'doc-1',
      appointmentId: 'apt-1',
      medicalRecordId: 'mr-1',
      priority: LabPriority.ROUTINE,
      tests: [{ labTestId: 'test-1' }],
    };
    const result = await controller.createOrder(dto, mockUser);
    expect(result).toHaveProperty('orderNumber', 'LAB-2026-100001');
  });

  it('should collect sample', async () => {
    const result = await controller.collectSample('ord-1', 'item-1', { sampleType: SampleType.BLOOD }, mockUser);
    expect(result).toHaveProperty('status', LabItemStatus.SAMPLE_COLLECTED);
  });

  it('should verify result', async () => {
    const result = await controller.verifyResult('ord-1', 'item-1', mockUser);
    expect(result).toHaveProperty('status', LabItemStatus.VERIFIED);
  });
});
