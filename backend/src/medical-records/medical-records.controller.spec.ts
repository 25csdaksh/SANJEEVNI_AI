import { Test, TestingModule } from '@nestjs/testing';
import { MedicalRecordsController } from './medical-records.controller';
import { MedicalRecordsService } from './medical-records.service';
import { MedicalRecordStatus } from '@prisma/client';

describe('MedicalRecordsController', () => {
  let controller: MedicalRecordsController;

  const mockUser = { id: 'usr-doc1', role: 'DOCTOR' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MedicalRecordsController],
      providers: [
        {
          provide: MedicalRecordsService,
          useValue: {
            create: jest.fn().mockResolvedValue({
              id: 'mr-1',
              recordNumber: 'MR-2026-100001',
              status: MedicalRecordStatus.FINAL,
            }),
            findAll: jest.fn().mockResolvedValue({
              data: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
            }),
            findOne: jest.fn().mockResolvedValue({
              id: 'mr-1',
              recordNumber: 'MR-2026-100001',
              status: MedicalRecordStatus.FINAL,
            }),
            getPatientTimeline: jest.fn().mockResolvedValue({
              data: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
            }),
            update: jest.fn().mockResolvedValue({
              id: 'mr-1',
              status: MedicalRecordStatus.AMENDED,
            }),
          },
        },
      ],
    }).compile();

    controller = module.get<MedicalRecordsController>(MedicalRecordsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create a medical consultation record', async () => {
    const dto = {
      appointmentId: 'apt-1',
      chiefComplaint: 'Severe migraine headache',
      vitalSigns: { temperature: 98.6, heartRate: 75 },
    };
    const result = await controller.create(dto, mockUser);
    expect(result).toHaveProperty('recordNumber', 'MR-2026-100001');
  });

  it('should return patient medical timeline', async () => {
    const result = await controller.getPatientTimeline('pat-1', {}, mockUser);
    expect(result).toHaveProperty('data');
    expect(result.meta).toHaveProperty('page', 1);
  });

  it('should update/amend medical record', async () => {
    const result = await controller.update('mr-1', { clinicalNotes: 'Amended' }, mockUser);
    expect(result).toHaveProperty('status', MedicalRecordStatus.AMENDED);
  });
});
