import { Test, TestingModule } from '@nestjs/testing';
import { DoctorsController } from './doctors.controller';
import { DoctorsService } from './doctors.service';

describe('DoctorsController', () => {
  let controller: DoctorsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DoctorsController],
      providers: [
        {
          provide: DoctorsService,
          useValue: {
            findAll: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOne: jest.fn().mockResolvedValue({ id: 'doc-1', doctorId: 'DOC-1001' }),
            create: jest.fn().mockResolvedValue({ id: 'doc-1', doctorId: 'DOC-1001' }),
            update: jest.fn().mockResolvedValue({ id: 'doc-1', specialization: 'Neurology' }),
            updateStatus: jest.fn().mockResolvedValue({ id: 'doc-1', availabilityStatus: 'BUSY' }),
          },
        },
      ],
    }).compile();

    controller = module.get<DoctorsController>(DoctorsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return doctor list', async () => {
    const res = await controller.findAll({});
    expect(res).toHaveProperty('data');
  });
});
