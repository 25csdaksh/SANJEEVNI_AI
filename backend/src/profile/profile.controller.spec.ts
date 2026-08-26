import { Test, TestingModule } from '@nestjs/testing';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';

describe('ProfileController', () => {
  let controller: ProfileController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProfileController],
      providers: [
        {
          provide: ProfileService,
          useValue: {
            getProfile: jest.fn().mockResolvedValue({ id: 'usr-1', email: 'me@example.com' }),
            updateProfile: jest.fn().mockResolvedValue({ id: 'usr-1', firstName: 'Updated' }),
          },
        },
      ],
    }).compile();

    controller = module.get<ProfileController>(ProfileController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return profile', async () => {
    const res = await controller.getProfile('usr-1');
    expect(res).toHaveProperty('id', 'usr-1');
  });
});
