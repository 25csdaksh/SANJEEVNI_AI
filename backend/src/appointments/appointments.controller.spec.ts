import { Test, TestingModule } from '@nestjs/testing';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { AppointmentStatus, AppointmentType } from '@prisma/client';

describe('AppointmentsController', () => {
  let controller: AppointmentsController;

  const mockUser = { id: 'usr-admin', role: 'ADMIN' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppointmentsController],
      providers: [
        {
          provide: AppointmentsService,
          useValue: {
            create: jest.fn().mockResolvedValue({
              id: 'apt-1',
              appointmentNumber: 'APT-2026-100001',
              status: AppointmentStatus.PENDING,
            }),
            findAll: jest.fn().mockResolvedValue({
              data: [],
              meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
            }),
            findOne: jest.fn().mockResolvedValue({
              id: 'apt-1',
              appointmentNumber: 'APT-2026-100001',
              status: AppointmentStatus.PENDING,
            }),
            update: jest.fn().mockResolvedValue({ id: 'apt-1', notes: 'Updated notes' }),
            confirm: jest.fn().mockResolvedValue({ id: 'apt-1', status: AppointmentStatus.CONFIRMED }),
            cancel: jest.fn().mockResolvedValue({ id: 'apt-1', status: AppointmentStatus.CANCELLED }),
            reschedule: jest.fn().mockResolvedValue({ id: 'apt-1', status: AppointmentStatus.RESCHEDULED }),
            complete: jest.fn().mockResolvedValue({ id: 'apt-1', status: AppointmentStatus.COMPLETED }),
            noShow: jest.fn().mockResolvedValue({ id: 'apt-1', status: AppointmentStatus.NO_SHOW }),
          },
        },
      ],
    }).compile();

    controller = module.get<AppointmentsController>(AppointmentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create an appointment', async () => {
    const dto = {
      patientId: 'pat-1',
      doctorId: 'doc-1',
      departmentId: 'dept-1',
      scheduledStart: '2026-09-01T10:00:00.000Z',
      scheduledEnd: '2026-09-01T10:30:00.000Z',
      type: AppointmentType.IN_PERSON,
    };
    const result = await controller.create(dto, mockUser);
    expect(result).toHaveProperty('appointmentNumber', 'APT-2026-100001');
  });

  it('should list appointments with pagination', async () => {
    const result = await controller.findAll({}, mockUser);
    expect(result).toHaveProperty('data');
    expect(result.meta).toHaveProperty('page', 1);
  });

  it('should confirm appointment', async () => {
    const result = await controller.confirm('apt-1', mockUser);
    expect(result).toHaveProperty('status', AppointmentStatus.CONFIRMED);
  });

  it('should complete appointment', async () => {
    const result = await controller.complete('apt-1', mockUser);
    expect(result).toHaveProperty('status', AppointmentStatus.COMPLETED);
  });
});
