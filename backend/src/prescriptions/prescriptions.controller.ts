import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PrescriptionsService } from './prescriptions.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { UpdatePrescriptionDto } from './dto/update-prescription.dto';
import { PrescriptionQueryDto } from './dto/prescription-query.dto';
import { CancelPrescriptionDto } from './dto/cancel-prescription.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Prescription Management')
@ApiBearerAuth()
@Controller()
export class PrescriptionsController {
  constructor(private readonly prescriptionsService: PrescriptionsService) {}

  @Post('prescriptions')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Issue a new prescription with medicine items (Doctor/Admin)' })
  @ApiResponse({ status: 201, description: 'Prescription created successfully' })
  @ApiResponse({ status: 409, description: 'Duplicate prescription for medical record prevented' })
  async create(@Body() dto: CreatePrescriptionDto, @CurrentUser() user: any) {
    return this.prescriptionsService.create(dto, user);
  }

  @Get('prescriptions')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get list of prescriptions with search, filtering & pagination' })
  @ApiResponse({ status: 200, description: 'Paginated list of prescriptions' })
  async findAll(@Query() query: PrescriptionQueryDto, @CurrentUser() user: any) {
    return this.prescriptionsService.findAll(query, user);
  }

  @Get('prescriptions/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get detailed prescription with items by ID' })
  @ApiResponse({ status: 200, description: 'Prescription details' })
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.prescriptionsService.findOne(id, user);
  }

  @Get('patients/:patientId/prescriptions')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get patient prescription history' })
  @ApiResponse({ status: 200, description: 'Patient prescription history list' })
  async getPatientPrescriptions(
    @Param('patientId') patientId: string,
    @Query() query: PrescriptionQueryDto,
    @CurrentUser() user: any,
  ) {
    return this.prescriptionsService.getPatientPrescriptions(patientId, query, user);
  }

  @Patch('prescriptions/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Amend active prescription or items (Doctor/Admin only)' })
  @ApiResponse({ status: 200, description: 'Prescription updated successfully' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePrescriptionDto,
    @CurrentUser() user: any,
  ) {
    return this.prescriptionsService.update(id, dto, user);
  }

  @Post('prescriptions/:id/cancel')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Cancel an active prescription with reason' })
  @ApiResponse({ status: 200, description: 'Prescription cancelled successfully' })
  async cancel(
    @Param('id') id: string,
    @Body() dto: CancelPrescriptionDto,
    @CurrentUser() user: any,
  ) {
    return this.prescriptionsService.cancel(id, dto, user);
  }
}
