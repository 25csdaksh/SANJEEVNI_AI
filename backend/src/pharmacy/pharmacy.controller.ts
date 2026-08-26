import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PharmacyService } from './pharmacy.service';
import { CreateMedicineCategoryDto } from './dto/create-medicine-category.dto';
import { UpdateMedicineCategoryDto } from './dto/update-medicine-category.dto';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { MedicineQueryDto } from './dto/medicine-query.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import { DispensePrescriptionDto } from './dto/dispense-prescription.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Pharmacy Management & Inventory')
@ApiBearerAuth()
@Controller()
export class PharmacyController {
  constructor(private readonly pharmacyService: PharmacyService) {}

  // --- MEDICINE CATEGORIES ---
  @Get('pharmacy/categories')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get list of medicine categories' })
  async findAllCategories() {
    return this.pharmacyService.findAllCategories();
  }

  @Post('pharmacy/categories')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Create a new medicine category (Pharmacist/Admin)' })
  async createCategory(@Body() dto: CreateMedicineCategoryDto) {
    return this.pharmacyService.createCategory(dto);
  }

  @Patch('pharmacy/categories/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Update medicine category details (Pharmacist/Admin)' })
  async updateCategory(@Param('id') id: string, @Body() dto: UpdateMedicineCategoryDto) {
    return this.pharmacyService.updateCategory(id, dto);
  }

  // --- MEDICINES CATALOG ---
  @Get('pharmacy/medicines')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get list of medicines with search & low-stock indicators' })
  async findAllMedicines(@Query() query: MedicineQueryDto) {
    return this.pharmacyService.findAllMedicines(query);
  }

  @Get('pharmacy/medicines/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get detailed medicine information with active batches' })
  async findOneMedicine(@Param('id') id: string) {
    return this.pharmacyService.findOneMedicine(id);
  }

  @Post('pharmacy/medicines')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Add a new medicine to pharmacy master catalog (Pharmacist/Admin)' })
  async createMedicine(@Body() dto: CreateMedicineDto) {
    return this.pharmacyService.createMedicine(dto);
  }

  @Patch('pharmacy/medicines/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Update medicine catalog entry (Pharmacist/Admin)' })
  async updateMedicine(@Param('id') id: string, @Body() dto: UpdateMedicineDto) {
    return this.pharmacyService.updateMedicine(id, dto);
  }

  // --- SUPPLIERS & PURCHASES ---
  @Get('pharmacy/suppliers')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Get list of pharmaceutical suppliers' })
  async findAllSuppliers(@Query() query: PaginationQueryDto) {
    return this.pharmacyService.findAllSuppliers(query);
  }

  @Post('pharmacy/suppliers')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Add a new supplier (Pharmacist/Admin)' })
  async createSupplier(@Body() dto: CreateSupplierDto) {
    return this.pharmacyService.createSupplier(dto);
  }

  @Patch('pharmacy/suppliers/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Update supplier details (Pharmacist/Admin)' })
  async updateSupplier(@Param('id') id: string, @Body() dto: UpdateSupplierDto) {
    return this.pharmacyService.updateSupplier(id, dto);
  }

  @Post('pharmacy/purchases')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Receive stock purchase & create/update medicine batches' })
  @ApiResponse({ status: 201, description: 'Stock received and batches created' })
  async createPurchase(@Body() dto: CreatePurchaseDto, @CurrentUser() user: any) {
    return this.pharmacyService.createPurchase(dto, user);
  }

  // --- STOCK & INVENTORY REPORTS ---
  @Get('pharmacy/stock')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get overall stock overview by medicine' })
  async getStockOverview(@Query() query: PaginationQueryDto) {
    return this.pharmacyService.getStockOverview(query);
  }

  @Get('pharmacy/stock/low')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Get medicines below reorder level (Low Stock Alert)' })
  async getLowStockMedicines() {
    return this.pharmacyService.getLowStockMedicines();
  }

  @Get('pharmacy/stock/expiring')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Get batches expiring within upcoming 30 days' })
  async getExpiringStock(@Query('days') days?: number) {
    return this.pharmacyService.getExpiringStock(days ? Number(days) : 30);
  }

  @Get('pharmacy/stock/expired')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Get expired batches with remaining stock' })
  async getExpiredStock() {
    return this.pharmacyService.getExpiredStock();
  }

  @Post('pharmacy/stock/adjust')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Adjust batch stock level (Damage, Expiry, Correction)' })
  async adjustStock(@Body() dto: StockAdjustmentDto, @CurrentUser() user: any) {
    return this.pharmacyService.adjustStock(dto, user);
  }

  // --- PRESCRIPTION DISPENSING ---
  @Post('pharmacy/dispense')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST)
  @ApiOperation({ summary: 'Dispense prescription using FEFO (First Expiry, First Out) batch deduction' })
  @ApiResponse({ status: 201, description: 'Prescription dispensed & stock deducted' })
  @ApiResponse({ status: 409, description: 'Insufficient stock or expired batch error' })
  async dispense(@Body() dto: DispensePrescriptionDto, @CurrentUser() user: any) {
    return this.pharmacyService.dispense(dto, user);
  }

  @Get('pharmacy/dispensing')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get list of pharmacy dispensing records' })
  async findAllDispensings(@Query() query: PaginationQueryDto, @CurrentUser() user: any) {
    return this.pharmacyService.findAllDispensings(query, user);
  }

  @Get('patients/:patientId/pharmacy/dispensing')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.PHARMACIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get patient pharmacy dispensing history' })
  async getPatientDispensings(
    @Param('patientId') patientId: string,
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: any,
  ) {
    return this.pharmacyService.getPatientDispensings(patientId, query, user);
  }
}
