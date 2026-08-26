import { Test, TestingModule } from '@nestjs/testing';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { InvoiceItemType, InvoiceStatus, PaymentMethod, PaymentStatus, RefundStatus } from '@prisma/client';

describe('BillingController', () => {
  let controller: BillingController;

  const mockUser = { id: 'usr-acct1', role: 'ACCOUNTANT' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BillingController],
      providers: [
        {
          provide: BillingService,
          useValue: {
            createInvoice: jest.fn().mockResolvedValue({
              id: 'inv-1',
              invoiceNumber: 'INV-2026-100001',
              status: InvoiceStatus.DRAFT,
              totalAmount: 500,
              dueAmount: 500,
            }),
            findAllInvoices: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            findOneInvoice: jest.fn().mockResolvedValue({
              id: 'inv-1',
              invoiceNumber: 'INV-2026-100001',
              status: InvoiceStatus.ISSUED,
              totalAmount: 500,
              paidAmount: 0,
              dueAmount: 500,
            }),
            updateInvoice: jest.fn().mockResolvedValue({ id: 'inv-1', totalAmount: 480 }),
            issueInvoice: jest.fn().mockResolvedValue({ id: 'inv-1', status: InvoiceStatus.ISSUED }),
            cancelInvoice: jest.fn().mockResolvedValue({ id: 'inv-1', status: InvoiceStatus.CANCELLED }),
            recordPayment: jest.fn().mockResolvedValue({
              id: 'pay-1',
              paymentNumber: 'PAY-2026-100001',
              amount: 250,
              status: PaymentStatus.SUCCESS,
            }),
            findInvoicePayments: jest.fn().mockResolvedValue([]),
            findOnePayment: jest.fn().mockResolvedValue({
              id: 'pay-1',
              paymentNumber: 'PAY-2026-100001',
              amount: 250,
            }),
            refundPayment: jest.fn().mockResolvedValue({
              id: 'ref-1',
              refundNumber: 'REF-2026-100001',
              amount: 100,
              status: RefundStatus.COMPLETED,
            }),
            getPatientInvoices: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
            getPatientPayments: jest.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
          },
        },
      ],
    }).compile();

    controller = module.get<BillingController>(BillingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create invoice with calculated totals', async () => {
    const dto = {
      patientId: 'pat-1',
      items: [
        {
          itemType: InvoiceItemType.CONSULTATION,
          description: 'Doctor Consultation',
          quantity: 1,
          unitPrice: 500,
        },
      ],
    };
    const result = await controller.createInvoice(dto, mockUser);
    expect(result).toHaveProperty('invoiceNumber', 'INV-2026-100001');
    expect(result).toHaveProperty('dueAmount', 500);
  });

  it('should record payment on invoice', async () => {
    const dto = {
      amount: 250,
      method: PaymentMethod.UPI,
      transactionReference: 'TXN-12345',
    };
    const result = await controller.recordPayment('inv-1', dto, mockUser);
    expect(result).toHaveProperty('paymentNumber', 'PAY-2026-100001');
    expect(result).toHaveProperty('amount', 250);
  });

  it('should process refund for payment', async () => {
    const dto = {
      amount: 100,
      reason: 'Duplicate payment refund',
    };
    const result = await controller.refundPayment('pay-1', dto, mockUser);
    expect(result).toHaveProperty('refundNumber', 'REF-2026-100001');
  });
});
