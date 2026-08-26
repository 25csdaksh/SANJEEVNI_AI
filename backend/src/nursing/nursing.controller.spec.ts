import { Test, TestingModule } from '@nestjs/testing';
import { NursingController } from './nursing.controller';
import { NursingService } from './nursing.service';
import { FluidType, MedicationAdminStatus, NursingNoteType, ShiftType, TaskPriority, TaskStatus } from '@prisma/client';

describe('NursingController', () => {
  let controller: NursingController;

  const mockUser = { id: 'usr-nurse1', role: 'NURSE' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NursingController],
      providers: [
        {
          provide: NursingService,
          useValue: {
            createAssignment: jest.fn().mockResolvedValue({ id: 'asgn-1', shift: ShiftType.MORNING }),
            findAllAssignments: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOneAssignment: jest.fn().mockResolvedValue({ id: 'asgn-1', shift: ShiftType.MORNING }),
            updateAssignment: jest.fn().mockResolvedValue({ id: 'asgn-1', shift: ShiftType.NIGHT }),
            completeAssignment: jest.fn().mockResolvedValue({ id: 'asgn-1', status: 'COMPLETED' }),
            recordVitals: jest.fn().mockResolvedValue({ id: 'vit-1', temperature: 37.0, heartRate: 72 }),
            getAdmissionVitals: jest.fn().mockResolvedValue([]),
            createNote: jest.fn().mockResolvedValue({ id: 'note-1', noteType: NursingNoteType.CARE_NOTE }),
            findAllNotes: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            updateNote: jest.fn().mockResolvedValue({ id: 'note-1', content: 'Updated note' }),
            createTask: jest.fn().mockResolvedValue({ id: 'task-1', title: 'Wound Care', status: TaskStatus.PENDING }),
            startTask: jest.fn().mockResolvedValue({ id: 'task-1', status: TaskStatus.IN_PROGRESS }),
            completeTask: jest.fn().mockResolvedValue({ id: 'task-1', status: TaskStatus.COMPLETED }),
            cancelTask: jest.fn().mockResolvedValue({ id: 'task-1', status: TaskStatus.CANCELLED }),
            recordMedicationAdmin: jest.fn().mockResolvedValue({ id: 'mar-1', status: MedicationAdminStatus.ADMINISTERED }),
            updateMedicationStatus: jest.fn().mockResolvedValue({ id: 'mar-1', status: MedicationAdminStatus.REFUSED }),
            recordFluid: jest.fn().mockResolvedValue({ id: 'fl-1', type: FluidType.INTAKE, volume: 500 }),
            getAdmissionFluids: jest.fn().mockResolvedValue([]),
            createHandover: jest.fn().mockResolvedValue({ id: 'hnd-1', shift: ShiftType.MORNING }),
            findAllHandovers: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            getIPDClinicalTimeline: jest.fn().mockResolvedValue({ admissionNumber: 'ADM-2026-100001', timeline: [] }),
          },
        },
      ],
    }).compile();

    controller = module.get<NursingController>(NursingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create nursing assignment', async () => {
    const dto = {
      admissionId: 'adm-1',
      nurseId: 'nurse-1',
      wardId: 'ward-1',
      shift: ShiftType.MORNING,
      startTime: '2026-08-27T08:00:00.000Z',
      endTime: '2026-08-27T16:00:00.000Z',
    };
    const result = await controller.createAssignment(dto, mockUser);
    expect(result).toHaveProperty('id', 'asgn-1');
  });

  it('should record vital signs', async () => {
    const dto = { patientId: 'pat-1', temperature: 37.0, heartRate: 72, oxygenSaturation: 99.0 };
    const result = await controller.recordVitals(dto, mockUser);
    expect(result).toHaveProperty('id', 'vit-1');
  });

  it('should create nursing care task and transition states', async () => {
    const dto = { admissionId: 'adm-1', patientId: 'pat-1', title: 'Wound Care', priority: TaskPriority.HIGH };
    const task = await controller.createTask(dto);
    expect(task).toHaveProperty('status', TaskStatus.PENDING);

    const started = await controller.startTask('task-1');
    expect(started).toHaveProperty('status', TaskStatus.IN_PROGRESS);

    const completed = await controller.completeTask('task-1', mockUser);
    expect(completed).toHaveProperty('status', TaskStatus.COMPLETED);
  });

  it('should record medication administration (MAR)', async () => {
    const dto = {
      prescriptionItemId: 'item-1',
      admissionId: 'adm-1',
      patientId: 'pat-1',
      scheduledAt: '2026-08-27T08:00:00.000Z',
    };
    const mar = await controller.recordMedicationAdmin(dto, mockUser);
    expect(mar).toHaveProperty('status', MedicationAdminStatus.ADMINISTERED);
  });

  it('should record fluid intake/output', async () => {
    const dto = { admissionId: 'adm-1', patientId: 'pat-1', type: FluidType.INTAKE, volume: 500, source: 'IV Saline' };
    const fluid = await controller.recordFluid(dto, mockUser);
    expect(fluid).toHaveProperty('volume', 500);
  });

  it('should return aggregated IPD clinical timeline', async () => {
    const timeline = await controller.getIPDClinicalTimeline('adm-1', mockUser);
    expect(timeline).toHaveProperty('admissionNumber', 'ADM-2026-100001');
  });
});
