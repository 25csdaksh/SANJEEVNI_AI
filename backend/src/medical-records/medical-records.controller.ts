import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { MedicalRecordsService } from './medical-records.service';
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';
import { UpdateMedicalRecordDto } from './dto/update-medical-record.dto';
import { MedicalRecordQueryDto } from './dto/medical-record-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Medical Records & Clinical Consultation')
@ApiBearerAuth()
@Controller()
export class MedicalRecordsController {
  constructor(private readonly medicalRecordsService: MedicalRecordsService) {}

  @Post('medical-records')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Create a new clinical consultation record from appointment (Doctor/Admin)' })
  @ApiResponse({ status: 201, description: 'Medical record created & appointment marked completed' })
  @ApiResponse({ status: 409, description: 'Duplicate consultation for appointment prevented' })
  async create(@Body() dto: CreateMedicalRecordDto, @CurrentUser() user: any) {
    return this.medicalRecordsService.create(dto, user);
  }

  @Get('medical-records')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get list of medical consultation records with pagination & filtering' })
  @ApiResponse({ status: 200, description: 'Paginated medical records list' })
  async findAll(@Query() query: MedicalRecordQueryDto, @CurrentUser() user: any) {
    return this.medicalRecordsService.findAll(query, user);
  }

  @Get('medical-records/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get detailed medical consultation record by ID' })
  @ApiResponse({ status: 200, description: 'Medical record details' })
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.medicalRecordsService.findOne(id, user);
  }

  @Get('patients/:patientId/medical-records')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get chronological patient medical timeline history' })
  @ApiResponse({ status: 200, description: 'Patient medical timeline history' })
  async getPatientTimeline(
    @Param('patientId') patientId: string,
    @Query() query: MedicalRecordQueryDto,
    @CurrentUser() user: any,
  ) {
    return this.medicalRecordsService.getPatientTimeline(patientId, query, user);
  }

  @Patch('medical-records/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Update/Amend clinical consultation notes (Doctor/Admin only)' })
  @ApiResponse({ status: 200, description: 'Medical record amended successfully' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateMedicalRecordDto,
    @CurrentUser() user: any,
  ) {
    return this.medicalRecordsService.update(id, dto, user);
  }
}
