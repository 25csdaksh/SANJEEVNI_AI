import { Test, TestingModule } from '@nestjs/testing';
import { DepartmentsController } from './departments.controller';
import { DepartmentsService } from './departments.service';

describe('DepartmentsController', () => {
  let controller: DepartmentsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DepartmentsController],
      providers: [
        {
          provide: DepartmentsService,
          useValue: {
            findAll: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOne: jest.fn().mockResolvedValue({ id: 'dept-1', name: 'Cardiology' }),
            create: jest.fn().mockResolvedValue({ id: 'dept-1', name: 'Cardiology' }),
            update: jest.fn().mockResolvedValue({ id: 'dept-1', name: 'Cardiology Updated' }),
            remove: jest.fn().mockResolvedValue({ id: 'dept-1', status: 'INACTIVE' }),
          },
        },
      ],
    }).compile();

    controller = module.get<DepartmentsController>(DepartmentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return departments list', async () => {
    const res = await controller.findAll({});
    expect(res).toHaveProperty('data');
  });
});
