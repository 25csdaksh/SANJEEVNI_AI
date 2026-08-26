import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PatientsService } from './patients.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientQueryDto } from './dto/patient-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Patients Management')
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Get list of patients with pagination & search (Medical/Admin staff only)' })
  @ApiResponse({ status: 200, description: 'Paginated list of patients' })
  async findAll(@Query() query: PatientQueryDto) {
    return this.patientsService.findAll(query);
  }

  @Get(':id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.RECEPTIONIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get patient record details by ID (Patients restricted to own record)' })
  @ApiResponse({ status: 200, description: 'Patient record details' })
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.patientsService.findOne(id, user);
  }

  @Post()
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Register/Create a new patient record (Admin/Receptionist)' })
  @ApiResponse({ status: 201, description: 'Patient record created' })
  async create(@Body() dto: CreatePatientDto) {
    return this.patientsService.create(dto);
  }

  @Patch(':id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.RECEPTIONIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Update patient profile details' })
  @ApiResponse({ status: 200, description: 'Patient record updated' })
  async update(@Param('id') id: string, @Body() dto: UpdatePatientDto, @CurrentUser() user: any) {
    return this.patientsService.update(id, dto, user);
  }

  @Patch(':id/status')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Update patient account status (Admin/Receptionist)' })
  @ApiResponse({ status: 200, description: 'Patient account status updated' })
  async updateStatus(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.patientsService.updateStatus(id, isActive);
  }
}
