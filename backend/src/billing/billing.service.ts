import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { InvoiceQueryDto } from './dto/invoice-query.dto';
import { CancelInvoiceDto } from './dto/cancel-invoice.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { formatPaginatedResponse } from '../common/utils/pagination.util';
import {
  InvoiceStatus,
  PaymentStatus,
  Prisma,
  RefundStatus,
} from '@prisma/client';
import { RoleType } from '../common/constants/roles.enum';
import { NOTIFICATION_QUEUE } from '../jobs/notification.processor';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notificationQueue: Queue,
  ) {}

  // --- INVOICE GENERATION & CALCULATIONS ---
  async createInvoice(dto: CreateInvoiceDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: dto.patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Patient '${dto.patientId}' not found`);
    }

    // Calculate line items with Decimal precision
    let subtotalDecimal = new Prisma.Decimal(0);
    const lineItemsData = dto.items.map((item) => {
      const q = new Prisma.Decimal(item.quantity);
      const price = new Prisma.Decimal(item.unitPrice);
      const disc = new Prisma.Decimal(item.discountAmount || 0);
      const tax = new Prisma.Decimal(item.taxAmount || 0);

      const lineTotal = price.mul(q).sub(disc).add(tax);
      subtotalDecimal = subtotalDecimal.add(lineTotal);

      return {
        itemType: item.itemType,
        referenceType: item.referenceType,
        referenceId: item.referenceId,
        description: item.description,
        quantity: item.quantity,
        unitPrice: price,
        discountAmount: disc,
        taxAmount: tax,
        totalAmount: lineTotal,
      };
    });

    const invoiceDiscount = new Prisma.Decimal(dto.discountAmount || 0);
    const invoiceTax = new Prisma.Decimal(dto.taxAmount || 0);

    if (invoiceDiscount.gt(subtotalDecimal)) {
      throw new BadRequestException('Invoice discount amount cannot exceed subtotal amount');
    }

    const totalDecimal = subtotalDecimal.sub(invoiceDiscount).add(invoiceTax);
    const dueDecimal = totalDecimal;

    const year = new Date().getFullYear();
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const invoiceNumber = `INV-${year}-${randomNum}`;

    const invoice = await this.prisma.invoice.create({
      data: {
        invoiceNumber,
        patientId: dto.patientId,
        status: InvoiceStatus.DRAFT,
        subtotal: subtotalDecimal,
        discountAmount: invoiceDiscount,
        taxAmount: invoiceTax,
        totalAmount: totalDecimal,
        paidAmount: new Prisma.Decimal(0),
        dueAmount: dueDecimal,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        createdById: currentUser.id,
        items: {
          create: lineItemsData,
        },
      },
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
        items: true,
      },
    });

    // Queue Notification
    try {
      await this.notificationQueue.add('sendWelcomeEmail', {
        type: 'InvoiceCreated',
        invoiceNumber: invoice.invoiceNumber,
        email: invoice.patient.user.email,
      });
    } catch (e) {
      this.logger.warn(`Failed to queue notification: ${e.message}`);
    }

    return invoice;
  }

  async findAllInvoices(query: InvoiceQueryDto, currentUser: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.InvoiceWhereInput = {};

    // Resource Privacy
    if (currentUser.role === RoleType.PATIENT) {
      where.patient = { userId: currentUser.id };
    } else if (query.patientId) {
      where.patientId = query.patientId;
    }

    if (query.status) where.status = query.status;

    if (query.dateFrom || query.dateTo) {
      where.issuedAt = {};
      if (query.dateFrom) where.issuedAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.issuedAt.lte = new Date(query.dateTo);
    }

    if (query.search) {
      where.OR = [
        { invoiceNumber: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          patient: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
          createdBy: { select: { firstName: true, lastName: true } },
          items: true,
          payments: true,
        },
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return formatPaginatedResponse(invoices, total, page, limit);
  }

  async findOneInvoice(id: string, currentUser: any) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        patient: { include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } } },
        createdBy: { select: { firstName: true, lastName: true } },
        items: true,
        payments: {
          orderBy: { paidAt: 'desc' },
          include: { recordedBy: { select: { firstName: true, lastName: true } }, refunds: true },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice '${id}' not found`);
    }

    if (currentUser.role === RoleType.PATIENT && invoice.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's invoice");
    }

    return invoice;
  }

  async updateInvoice(id: string, dto: UpdateInvoiceDto, currentUser: any) {
    const invoice = await this.findOneInvoice(id, currentUser);

    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException(`Cannot modify invoice '${invoice.invoiceNumber}' because it is in '${invoice.status}' status`);
    }

    const newDiscount = dto.discountAmount !== undefined ? new Prisma.Decimal(dto.discountAmount) : new Prisma.Decimal(invoice.discountAmount.toString());
    const newTax = dto.taxAmount !== undefined ? new Prisma.Decimal(dto.taxAmount) : new Prisma.Decimal(invoice.taxAmount.toString());

    const subtotal = new Prisma.Decimal(invoice.subtotal.toString());
    if (newDiscount.gt(subtotal)) {
      throw new BadRequestException('Discount amount cannot exceed subtotal');
    }

    const newTotal = subtotal.sub(newDiscount).add(newTax);
    const newDue = newTotal.sub(new Prisma.Decimal(invoice.paidAmount.toString()));

    return this.prisma.invoice.update({
      where: { id },
      data: {
        discountAmount: newDiscount,
        taxAmount: newTax,
        totalAmount: newTotal,
        dueAmount: newDue,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined,
      },
      include: { items: true },
    });
  }

  async issueInvoice(id: string, currentUser: any) {
    const invoice = await this.findOneInvoice(id, currentUser);

    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException(`Invoice '${invoice.invoiceNumber}' is already in '${invoice.status}' status`);
    }

    return this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.ISSUED,
        issuedAt: new Date(),
      },
    });
  }

  async cancelInvoice(id: string, dto: CancelInvoiceDto, currentUser: any) {
    const invoice = await this.findOneInvoice(id, currentUser);

    if (invoice.status === InvoiceStatus.CANCELLED) {
      throw new BadRequestException(`Invoice '${invoice.invoiceNumber}' is already cancelled`);
    }

    const paid = new Prisma.Decimal(invoice.paidAmount.toString());
    if (paid.gt(0)) {
      throw new ConflictException(
        `Cannot cancel invoice '${invoice.invoiceNumber}' because payments amounting to ${paid.toString()} have already been recorded. Please process refunds first.`,
      );
    }

    return this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.CANCELLED,
        cancelledAt: new Date(),
        cancellationReason: dto.cancellationReason,
      },
    });
  }

  // --- PAYMENT RECORDING & OVERPAYMENT PREVENTION ---
  async recordPayment(invoiceId: string, dto: CreatePaymentDto, currentUser: any) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice '${invoiceId}' not found`);
    }

    if (
      invoice.status === InvoiceStatus.CANCELLED ||
      invoice.status === InvoiceStatus.PAID ||
      invoice.status === InvoiceStatus.REFUNDED
    ) {
      throw new BadRequestException(`Cannot record payment on invoice in '${invoice.status}' status`);
    }

    const payAmountDecimal = new Prisma.Decimal(dto.amount);
    const dueDecimal = new Prisma.Decimal(invoice.dueAmount.toString());

    // Overpayment Prevention (409 Conflict)
    if (payAmountDecimal.gt(dueDecimal)) {
      throw new ConflictException(
        `Payment amount (${payAmountDecimal.toString()}) exceeds outstanding due balance (${dueDecimal.toString()}) for Invoice '${invoice.invoiceNumber}'`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const paymentNumber = `PAY-${year}-${randomNum}`;

      const payment = await tx.payment.create({
        data: {
          paymentNumber,
          invoiceId: invoice.id,
          amount: payAmountDecimal,
          method: dto.method,
          status: PaymentStatus.SUCCESS,
          transactionReference: dto.transactionReference,
          notes: dto.notes,
          recordedById: currentUser.id,
        },
        include: { recordedBy: { select: { firstName: true, lastName: true } } },
      });

      const updatedPaid = new Prisma.Decimal(invoice.paidAmount.toString()).add(payAmountDecimal);
      const updatedDue = new Prisma.Decimal(invoice.totalAmount.toString()).sub(updatedPaid);

      const newStatus = updatedDue.equals(0) ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID;

      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          paidAmount: updatedPaid,
          dueAmount: updatedDue,
          status: newStatus,
        },
      });

      return payment;
    });
  }

  async findInvoicePayments(invoiceId: string, currentUser: any) {
    const invoice = await this.findOneInvoice(invoiceId, currentUser);
    return this.prisma.payment.findMany({
      where: { invoiceId: invoice.id },
      orderBy: { paidAt: 'desc' },
      include: { recordedBy: { select: { firstName: true, lastName: true } }, refunds: true },
    });
  }

  async findOnePayment(id: string, currentUser: any) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        invoice: { include: { patient: true } },
        recordedBy: { select: { firstName: true, lastName: true } },
        refunds: true,
      },
    });

    if (!payment) {
      throw new NotFoundException(`Payment '${id}' not found`);
    }

    if (currentUser.role === RoleType.PATIENT && payment.invoice.patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's payment record");
    }

    return payment;
  }

  // --- REFUND WORKFLOW ---
  async refundPayment(paymentId: string, dto: RefundPaymentDto, currentUser: any) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { invoice: true, refunds: true },
    });

    if (!payment) {
      throw new NotFoundException(`Payment '${paymentId}' not found`);
    }

    if (payment.status !== PaymentStatus.SUCCESS && payment.status !== PaymentStatus.REFUNDED) {
      throw new BadRequestException(`Cannot refund payment in '${payment.status}' status`);
    }

    const refundAmountDecimal = new Prisma.Decimal(dto.amount);
    const originalPaymentAmount = new Prisma.Decimal(payment.amount.toString());

    // Calculate sum of previous refunds
    const previousRefundsTotal = payment.refunds.reduce(
      (acc, r) => acc.add(new Prisma.Decimal(r.amount.toString())),
      new Prisma.Decimal(0),
    );

    const remainingRefundable = originalPaymentAmount.sub(previousRefundsTotal);
    if (refundAmountDecimal.gt(remainingRefundable)) {
      throw new ConflictException(
        `Refund amount (${refundAmountDecimal.toString()}) exceeds remaining refundable amount (${remainingRefundable.toString()}) for Payment '${payment.paymentNumber}'`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const refundNumber = `REF-${year}-${randomNum}`;

      const refund = await tx.refund.create({
        data: {
          refundNumber,
          paymentId: payment.id,
          amount: refundAmountDecimal,
          reason: dto.reason,
          status: RefundStatus.COMPLETED,
          processedById: currentUser.id,
        },
      });

      // Update payment status if fully refunded
      const newRefundsTotal = previousRefundsTotal.add(refundAmountDecimal);
      if (newRefundsTotal.equals(originalPaymentAmount)) {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.REFUNDED },
        });
      }

      // Update invoice paid and due amounts
      const currentPaid = new Prisma.Decimal(payment.invoice.paidAmount.toString());
      const updatedPaid = currentPaid.sub(refundAmountDecimal);
      const updatedDue = new Prisma.Decimal(payment.invoice.totalAmount.toString()).sub(updatedPaid);

      let updatedInvoiceStatus = payment.invoice.status;
      if (updatedPaid.equals(0)) {
        updatedInvoiceStatus = InvoiceStatus.REFUNDED;
      } else if (updatedDue.gt(0)) {
        updatedInvoiceStatus = InvoiceStatus.PARTIALLY_PAID;
      }

      await tx.invoice.update({
        where: { id: payment.invoice.id },
        data: {
          paidAmount: updatedPaid,
          dueAmount: updatedDue,
          status: updatedInvoiceStatus,
        },
      });

      return refund;
    });
  }

  // --- PATIENT BILLING HISTORY ---
  async getPatientInvoices(patientId: string, query: InvoiceQueryDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundException(`Patient record '${patientId}' not found`);

    if (currentUser.role === RoleType.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's billing history");
    }

    query.patientId = patientId;
    return this.findAllInvoices(query, currentUser);
  }

  async getPatientPayments(patientId: string, query: PaymentQueryDto, currentUser: any) {
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundException(`Patient record '${patientId}' not found`);

    if (currentUser.role === RoleType.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException("Access denied: You cannot view another patient's payment history");
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.PaymentWhereInput = {
      invoice: { patientId },
    };

    if (query.status) where.status = query.status;
    if (query.method) where.method = query.method;

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { paidAt: 'desc' },
        include: {
          invoice: { select: { invoiceNumber: true, totalAmount: true, status: true } },
          recordedBy: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return formatPaginatedResponse(payments, total, page, limit);
  }
}
