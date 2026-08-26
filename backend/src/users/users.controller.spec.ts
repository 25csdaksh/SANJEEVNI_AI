import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            findAll: jest.fn().mockResolvedValue({
              data: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
            }),
            findOne: jest.fn().mockResolvedValue({ id: 'usr-1', email: 'test@example.com' }),
            update: jest.fn().mockResolvedValue({ id: 'usr-1', firstName: 'Updated' }),
            updateStatus: jest.fn().mockResolvedValue({ id: 'usr-1', isActive: false }),
            remove: jest.fn().mockResolvedValue({ id: 'usr-1', isActive: false }),
          },
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return paginated users', async () => {
    const res = await controller.findAll({});
    expect(res).toHaveProperty('data');
    expect(res.meta).toHaveProperty('page', 1);
  });

  it('should return user by id', async () => {
    const res = await controller.findOne('usr-1');
    expect(res).toHaveProperty('id', 'usr-1');
  });
});
