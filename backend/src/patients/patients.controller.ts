import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PatientsService } from './patients.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Patients Management')
@ApiBearerAuth()
@Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.RECEPTIONIST)
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  @ApiOperation({ summary: 'Get list of patients (Authorized medical/admin staff only)' })
  @ApiResponse({ status: 200, description: 'List of patients' })
  async findAll() {
    return this.patientsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get patient record details by ID' })
  @ApiResponse({ status: 200, description: 'Patient details' })
  async findOne(@Param('id') id: string) {
    return this.patientsService.findOne(id);
  }
}
