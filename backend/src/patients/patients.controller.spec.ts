import { Test, TestingModule } from '@nestjs/testing';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';

describe('PatientsController', () => {
  let controller: PatientsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PatientsController],
      providers: [
        {
          provide: PatientsService,
          useValue: {
            findAll: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOne: jest.fn().mockResolvedValue({ id: 'pat-1', patientId: 'PAT-1001' }),
            create: jest.fn().mockResolvedValue({ id: 'pat-1', patientId: 'PAT-1001' }),
            update: jest.fn().mockResolvedValue({ id: 'pat-1', gender: 'MALE' }),
            updateStatus: jest.fn().mockResolvedValue({ id: 'pat-1', isActive: true }),
          },
        },
      ],
    }).compile();

    controller = module.get<PatientsController>(PatientsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return patient list', async () => {
    const res = await controller.findAll({});
    expect(res).toHaveProperty('data');
  });
});
