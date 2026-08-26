import { Test, TestingModule } from '@nestjs/testing';
import { InpatientController } from './inpatient.controller';
import { InpatientService } from './inpatient.service';
import { AdmissionStatus, BedStatus, RoomType, WardType } from '@prisma/client';

describe('InpatientController', () => {
  let controller: InpatientController;

  const mockUser = { id: 'usr-recep1', role: 'RECEPTIONIST' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InpatientController],
      providers: [
        {
          provide: InpatientService,
          useValue: {
            findAllWards: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOneWard: jest.fn().mockResolvedValue({ id: 'ward-1', wardCode: 'WARD-GEN-01', name: 'General Ward' }),
            createWard: jest.fn().mockResolvedValue({ id: 'ward-1', wardCode: 'WARD-GEN-01', name: 'General Ward' }),
            updateWard: jest.fn().mockResolvedValue({ id: 'ward-1', name: 'Updated Ward' }),
            findAllRooms: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            createRoom: jest.fn().mockResolvedValue({ id: 'room-1', roomNumber: 'R-101' }),
            updateRoom: jest.fn().mockResolvedValue({ id: 'room-1', roomNumber: 'R-101-A' }),
            getAvailableBeds: jest.fn().mockResolvedValue([]),
            createBed: jest.fn().mockResolvedValue({ id: 'bed-1', bedNumber: 'B-01', status: BedStatus.AVAILABLE }),
            updateBed: jest.fn().mockResolvedValue({ id: 'bed-1', status: BedStatus.MAINTENANCE }),
            createAdmission: jest.fn().mockResolvedValue({
              id: 'adm-1',
              admissionNumber: 'ADM-2026-100001',
              status: AdmissionStatus.ADMITTED,
            }),
            getCurrentInpatients: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findAllAdmissions: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOneAdmission: jest.fn().mockResolvedValue({
              id: 'adm-1',
              admissionNumber: 'ADM-2026-100001',
              status: AdmissionStatus.ADMITTED,
            }),
            updateAdmission: jest.fn().mockResolvedValue({ id: 'adm-1', diagnosis: 'Updated diagnosis' }),
            transferBed: jest.fn().mockResolvedValue({
              admission: { id: 'adm-1', status: AdmissionStatus.TRANSFERRED },
              transfer: { id: 'trans-1' },
            }),
            discharge: jest.fn().mockResolvedValue({ id: 'adm-1', status: AdmissionStatus.DISCHARGED }),
            getPatientAdmissions: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
          },
        },
      ],
    }).compile();

    controller = module.get<InpatientController>(InpatientController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create ward', async () => {
    const dto = { wardCode: 'WARD-GEN-01', name: 'General Ward', wardType: WardType.GENERAL };
    const result = await controller.createWard(dto);
    expect(result).toHaveProperty('wardCode', 'WARD-GEN-01');
  });

  it('should admit patient & allocate bed', async () => {
    const dto = {
      patientId: 'pat-1',
      doctorId: 'doc-1',
      departmentId: 'dept-1',
      wardId: 'ward-1',
      roomId: 'room-1',
      bedId: 'bed-1',
      reason: 'Acute appendicitis',
    };
    const result = await controller.createAdmission(dto, mockUser);
    expect(result).toHaveProperty('admissionNumber', 'ADM-2026-100001');
    expect(result).toHaveProperty('status', AdmissionStatus.ADMITTED);
  });

  it('should transfer patient bed', async () => {
    const dto = { targetBedId: 'bed-2', reason: 'Upgraded to ICU' };
    const result = await controller.transferBed('adm-1', dto, mockUser);
    expect(result.admission).toHaveProperty('status', AdmissionStatus.TRANSFERRED);
  });

  it('should discharge patient & release bed', async () => {
    const dto = { reason: 'Treatment complete' };
    const result = await controller.discharge('adm-1', dto, mockUser);
    expect(result).toHaveProperty('status', AdmissionStatus.DISCHARGED);
  });
});
