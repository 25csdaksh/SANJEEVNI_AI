import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LaboratoryService } from './laboratory.service';
import { CreateLabCategoryDto } from './dto/create-lab-category.dto';
import { UpdateLabCategoryDto } from './dto/update-lab-category.dto';
import { CreateLabTestDto } from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';
import { LabTestQueryDto } from './dto/lab-test-query.dto';
import { CreateLabOrderDto } from './dto/create-lab-order.dto';
import { LabOrderQueryDto } from './dto/lab-order-query.dto';
import { CollectSampleDto } from './dto/collect-sample.dto';
import { EnterLabResultDto } from './dto/enter-lab-result.dto';
import { CancelLabOrderDto } from './dto/cancel-lab-order.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Laboratory Management')
@ApiBearerAuth()
@Controller()
export class LaboratoryController {
  constructor(private readonly laboratoryService: LaboratoryService) {}

  // --- CATEGORIES ---
  @Get('laboratory/categories')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.LAB_STAFF)
  @ApiOperation({ summary: 'Get list of lab test categories' })
  async findAllCategories() {
    return this.laboratoryService.findAllCategories();
  }

  @Get('laboratory/categories/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.LAB_STAFF)
  @ApiOperation({ summary: 'Get category details by ID' })
  async findOneCategory(@Param('id') id: string) {
    return this.laboratoryService.findOneCategory(id);
  }

  @Post('laboratory/categories')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Create a new lab test category (Admin only)' })
  async createCategory(@Body() dto: CreateLabCategoryDto) {
    return this.laboratoryService.createCategory(dto);
  }

  @Patch('laboratory/categories/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Update lab category details (Admin only)' })
  async updateCategory(@Param('id') id: string, @Body() dto: UpdateLabCategoryDto) {
    return this.laboratoryService.updateCategory(id, dto);
  }

  @Patch('laboratory/categories/:id/status')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Toggle category active status (Admin only)' })
  async toggleCategoryStatus(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.laboratoryService.toggleCategoryStatus(id, isActive);
  }

  // --- TESTS ---
  @Get('laboratory/tests')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.LAB_STAFF)
  @ApiOperation({ summary: 'Get list of lab tests in master catalog' })
  async findAllTests(@Query() query: LabTestQueryDto) {
    return this.laboratoryService.findAllTests(query);
  }

  @Get('laboratory/tests/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.LAB_STAFF)
  @ApiOperation({ summary: 'Get lab test details by ID' })
  async findOneTest(@Param('id') id: string) {
    return this.laboratoryService.findOneTest(id);
  }

  @Post('laboratory/tests')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Create a new lab test in master catalog (Admin only)' })
  async createTest(@Body() dto: CreateLabTestDto) {
    return this.laboratoryService.createTest(dto);
  }

  @Patch('laboratory/tests/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Update lab test details (Admin only)' })
  async updateTest(@Param('id') id: string, @Body() dto: UpdateLabTestDto) {
    return this.laboratoryService.updateTest(id, dto);
  }

  @Patch('laboratory/tests/:id/status')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Toggle test active status (Admin only)' })
  async toggleTestStatus(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.laboratoryService.toggleTestStatus(id, isActive);
  }

  // --- ORDERS ---
  @Post('laboratory/orders')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Place a new lab test order (Doctor/Admin)' })
  @ApiResponse({ status: 201, description: 'Lab order created successfully' })
  async createOrder(@Body() dto: CreateLabOrderDto, @CurrentUser() user: any) {
    return this.laboratoryService.createOrder(dto, user);
  }

  @Get('laboratory/orders')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.LAB_STAFF, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get list of lab orders with pagination & filtering' })
  async findAllOrders(@Query() query: LabOrderQueryDto, @CurrentUser() user: any) {
    return this.laboratoryService.findAllOrders(query, user);
  }

  @Get('laboratory/orders/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.LAB_STAFF, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get detailed lab order by ID' })
  async findOneOrder(@Param('id') id: string, @CurrentUser() user: any) {
    return this.laboratoryService.findOneOrder(id, user);
  }

  @Get('patients/:patientId/laboratory/orders')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.LAB_STAFF, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get patient laboratory order history' })
  async getPatientOrders(
    @Param('patientId') patientId: string,
    @Query() query: LabOrderQueryDto,
    @CurrentUser() user: any,
  ) {
    return this.laboratoryService.getPatientOrders(patientId, query, user);
  }

  @Post('laboratory/orders/:orderId/items/:itemId/collect')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.LAB_STAFF)
  @ApiOperation({ summary: 'Record sample collection for order item (Lab Staff/Admin)' })
  async collectSample(
    @Param('orderId') orderId: string,
    @Param('itemId') itemId: string,
    @Body() dto: CollectSampleDto,
    @CurrentUser() user: any,
  ) {
    return this.laboratoryService.collectSample(orderId, itemId, dto, user);
  }

  @Post('laboratory/orders/:orderId/items/:itemId/result')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.LAB_STAFF)
  @ApiOperation({ summary: 'Enter laboratory test result for item (Lab Staff/Admin)' })
  async enterResult(
    @Param('orderId') orderId: string,
    @Param('itemId') itemId: string,
    @Body() dto: EnterLabResultDto,
    @CurrentUser() user: any,
  ) {
    return this.laboratoryService.enterResult(orderId, itemId, dto, user);
  }

  @Post('laboratory/orders/:orderId/items/:itemId/verify')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.LAB_STAFF)
  @ApiOperation({ summary: 'Verify laboratory result & update order status (Lab Staff/Admin)' })
  async verifyResult(
    @Param('orderId') orderId: string,
    @Param('itemId') itemId: string,
    @CurrentUser() user: any,
  ) {
    return this.laboratoryService.verifyResult(orderId, itemId, user);
  }

  @Post('laboratory/orders/:id/cancel')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Cancel lab order with cancellation reason' })
  async cancelOrder(
    @Param('id') id: string,
    @Body() dto: CancelLabOrderDto,
    @CurrentUser() user: any,
  ) {
    return this.laboratoryService.cancelOrder(id, dto, user);
  }
}
