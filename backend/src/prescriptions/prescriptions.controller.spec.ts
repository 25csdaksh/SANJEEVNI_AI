import { Test, TestingModule } from '@nestjs/testing';
import { PrescriptionsController } from './prescriptions.controller';
import { PrescriptionsService } from './prescriptions.service';
import { PrescriptionStatus } from '@prisma/client';

describe('PrescriptionsController', () => {
  let controller: PrescriptionsController;

  const mockUser = { id: 'usr-doc1', role: 'DOCTOR' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PrescriptionsController],
      providers: [
        {
          provide: PrescriptionsService,
          useValue: {
            create: jest.fn().mockResolvedValue({
              id: 'rx-1',
              prescriptionNumber: 'RX-2026-100001',
              status: PrescriptionStatus.ACTIVE,
              items: [{ medicineName: 'Paracetamol', dosage: '500 mg', frequency: 'Twice daily', duration: '5 days' }],
            }),
            findAll: jest.fn().mockResolvedValue({
              data: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
            }),
            findOne: jest.fn().mockResolvedValue({
              id: 'rx-1',
              prescriptionNumber: 'RX-2026-100001',
              status: PrescriptionStatus.ACTIVE,
              items: [],
            }),
            getPatientPrescriptions: jest.fn().mockResolvedValue({
              data: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
            }),
            update: jest.fn().mockResolvedValue({
              id: 'rx-1',
              notes: 'Amended prescription notes',
            }),
            cancel: jest.fn().mockResolvedValue({
              id: 'rx-1',
              status: PrescriptionStatus.CANCELLED,
            }),
          },
        },
      ],
    }).compile();

    controller = module.get<PrescriptionsController>(PrescriptionsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should issue a prescription', async () => {
    const dto = {
      patientId: 'pat-1',
      doctorId: 'doc-1',
      appointmentId: 'apt-1',
      medicalRecordId: 'mr-1',
      items: [
        { medicineName: 'Paracetamol', dosage: '500 mg', frequency: 'Twice daily', duration: '5 days' },
      ],
    };
    const result = await controller.create(dto, mockUser);
    expect(result).toHaveProperty('prescriptionNumber', 'RX-2026-100001');
    expect(result.items).toHaveLength(1);
  });

  it('should return patient prescription history', async () => {
    const result = await controller.getPatientPrescriptions('pat-1', {}, mockUser);
    expect(result).toHaveProperty('data');
    expect(result.meta).toHaveProperty('page', 1);
  });

  it('should cancel active prescription', async () => {
    const result = await controller.cancel('rx-1', { cancellationReason: 'Allergic reaction' }, mockUser);
    expect(result).toHaveProperty('status', PrescriptionStatus.CANCELLED);
  });
});
