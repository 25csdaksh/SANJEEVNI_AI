import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BillingService } from './billing.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { InvoiceQueryDto } from './dto/invoice-query.dto';
import { CancelInvoiceDto } from './dto/cancel-invoice.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Billing & Payments Management')
@ApiBearerAuth()
@Controller()
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  // --- INVOICE MANAGEMENT ---
  @Post('billing/invoices')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Generate a new invoice with automated line item totals (Accountant/Admin/Receptionist)' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  async createInvoice(@Body() dto: CreateInvoiceDto, @CurrentUser() user: any) {
    return this.billingService.createInvoice(dto, user);
  }

  @Get('billing/invoices')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get paginated list of invoices with filters' })
  async findAllInvoices(@Query() query: InvoiceQueryDto, @CurrentUser() user: any) {
    return this.billingService.findAllInvoices(query, user);
  }

  @Get('billing/invoices/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get detailed invoice information with items & payment history' })
  async findOneInvoice(@Param('id') id: string, @CurrentUser() user: any) {
    return this.billingService.findOneInvoice(id, user);
  }

  @Patch('billing/invoices/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT)
  @ApiOperation({ summary: 'Update draft invoice amounts/notes (Accountant/Admin)' })
  async updateInvoice(@Param('id') id: string, @Body() dto: UpdateInvoiceDto, @CurrentUser() user: any) {
    return this.billingService.updateInvoice(id, dto, user);
  }

  @Post('billing/invoices/:id/issue')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Issue draft invoice to patient (Accountant/Admin/Receptionist)' })
  async issueInvoice(@Param('id') id: string, @CurrentUser() user: any) {
    return this.billingService.issueInvoice(id, user);
  }

  @Post('billing/invoices/:id/cancel')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT)
  @ApiOperation({ summary: 'Cancel unpaid invoice with reason (Accountant/Admin)' })
  async cancelInvoice(@Param('id') id: string, @Body() dto: CancelInvoiceDto, @CurrentUser() user: any) {
    return this.billingService.cancelInvoice(id, dto, user);
  }

  // --- PAYMENT RECORDING & REFUNDS ---
  @Post('billing/invoices/:invoiceId/payments')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Record full or partial payment on invoice with overpayment prevention' })
  @ApiResponse({ status: 201, description: 'Payment recorded successfully' })
  @ApiResponse({ status: 409, description: 'Payment amount exceeds outstanding balance' })
  async recordPayment(
    @Param('invoiceId') invoiceId: string,
    @Body() dto: CreatePaymentDto,
    @CurrentUser() user: any,
  ) {
    return this.billingService.recordPayment(invoiceId, dto, user);
  }

  @Get('billing/invoices/:invoiceId/payments')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get list of payments for an invoice' })
  async findInvoicePayments(@Param('invoiceId') invoiceId: string, @CurrentUser() user: any) {
    return this.billingService.findInvoicePayments(invoiceId, user);
  }

  @Get('billing/payments/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get payment record details (Receipt details)' })
  async findOnePayment(@Param('id') id: string, @CurrentUser() user: any) {
    return this.billingService.findOnePayment(id, user);
  }

  @Post('billing/payments/:id/refund')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT)
  @ApiOperation({ summary: 'Process full or partial refund for a successful payment (Accountant/Admin)' })
  async refundPayment(@Param('id') id: string, @Body() dto: RefundPaymentDto, @CurrentUser() user: any) {
    return this.billingService.refundPayment(id, dto, user);
  }

  // --- PATIENT BILLING HISTORY ---
  @Get('patients/:patientId/invoices')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get patient invoice history' })
  async getPatientInvoices(
    @Param('patientId') patientId: string,
    @Query() query: InvoiceQueryDto,
    @CurrentUser() user: any,
  ) {
    return this.billingService.getPatientInvoices(patientId, query, user);
  }

  @Get('patients/:patientId/payments')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.ACCOUNTANT, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get patient payment history' })
  async getPatientPayments(
    @Param('patientId') patientId: string,
    @Query() query: PaymentQueryDto,
    @CurrentUser() user: any,
  ) {
    return this.billingService.getPatientPayments(patientId, query, user);
  }
}
