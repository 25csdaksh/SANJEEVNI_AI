import { Test, TestingModule } from '@nestjs/testing';
import { DischargeController } from './discharge.controller';
import { DischargeService } from './discharge.service';
import { ConditionAtDischarge, DischargeRequestStatus, DischargeSummaryStatus } from '@prisma/client';

describe('DischargeController', () => {
  let controller: DischargeController;

  const mockUser = { id: 'usr-doc1', role: 'DOCTOR' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DischargeController],
      providers: [
        {
          provide: DischargeService,
          useValue: {
            createDischargeRequest: jest.fn().mockResolvedValue({ id: 'req-1', status: DischargeRequestStatus.REQUESTED }),
            findAllDischargeRequests: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOneDischargeRequest: jest.fn().mockResolvedValue({ id: 'req-1', status: DischargeRequestStatus.REQUESTED }),
            reviewRequest: jest.fn().mockResolvedValue({ id: 'req-1', status: DischargeRequestStatus.UNDER_REVIEW }),
            approveRequest: jest.fn().mockResolvedValue({ id: 'req-1', status: DischargeRequestStatus.APPROVED }),
            rejectRequest: jest.fn().mockResolvedValue({ id: 'req-1', status: DischargeRequestStatus.REJECTED }),
            createDischargeSummary: jest.fn().mockResolvedValue({ id: 'ds-1', summaryNumber: 'DS-2026-000001', status: DischargeSummaryStatus.DRAFT }),
            findAllDischargeSummaries: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOneDischargeSummary: jest.fn().mockResolvedValue({ id: 'ds-1', summaryNumber: 'DS-2026-000001', status: DischargeSummaryStatus.DRAFT }),
            getSummaryByAdmission: jest.fn().mockResolvedValue({ id: 'ds-1', summaryNumber: 'DS-2026-000001' }),
            updateDischargeSummary: jest.fn().mockResolvedValue({ id: 'ds-1', finalDiagnosis: 'Updated Diagnosis' }),
            finalizeDischargeSummary: jest.fn().mockResolvedValue({ id: 'ds-1', status: DischargeSummaryStatus.FINAL }),
            getChecklist: jest.fn().mockResolvedValue({ admissionId: 'adm-1', clinicalSummaryDone: true }),
            updateChecklist: jest.fn().mockResolvedValue({ admissionId: 'adm-1', billingCleared: true }),
            finalizeDischarge: jest.fn().mockResolvedValue({ id: 'adm-1', status: 'DISCHARGED' }),
            getPatientDischarges: jest.fn().mockResolvedValue([]),
          },
        },
      ],
    }).compile();

    controller = module.get<DischargeController>(DischargeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create discharge request', async () => {
    const dto = { admissionId: 'adm-1', reason: 'Treatment completed' };
    const result = await controller.createDischargeRequest(dto, mockUser);
    expect(result).toHaveProperty('status', DischargeRequestStatus.REQUESTED);
  });

  it('should approve discharge request', async () => {
    const dto = { notes: 'Approved' };
    const result = await controller.approveRequest('req-1', dto, mockUser);
    expect(result).toHaveProperty('status', DischargeRequestStatus.APPROVED);
  });

  it('should create draft discharge summary (DS-YYYY-XXXXXX)', async () => {
    const dto = {
      admissionId: 'adm-1',
      admissionReason: 'Acute appendicitis',
      finalDiagnosis: 'Acute appendicitis K35.80',
      clinicalSummary: 'Successful surgery',
      treatmentSummary: 'Laparoscopic appendectomy',
      conditionAtDischarge: ConditionAtDischarge.IMPROVED,
    };
    const summary = await controller.createDischargeSummary(dto, mockUser);
    expect(summary).toHaveProperty('summaryNumber', 'DS-2026-000001');
    expect(summary).toHaveProperty('status', DischargeSummaryStatus.DRAFT);
  });

  it('should finalize discharge summary', async () => {
    const finalized = await controller.finalizeDischargeSummary('ds-1', mockUser);
    expect(finalized).toHaveProperty('status', DischargeSummaryStatus.FINAL);
  });

  it('should finalize discharge & release bed', async () => {
    const discharged = await controller.finalizeDischarge('adm-1', mockUser);
    expect(discharged).toHaveProperty('status', 'DISCHARGED');
  });
});
