import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DoctorsService } from './doctors.service';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { UpdateDoctorDto } from './dto/update-doctor.dto';
import { UpdateDoctorStatusDto } from './dto/update-doctor-status.dto';
import { DoctorQueryDto } from './dto/doctor-query.dto';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Doctors Management')
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get list of active doctors with pagination & filtering (Public)' })
  @ApiResponse({ status: 200, description: 'Paginated list of doctors' })
  async findAll(@Query() query: DoctorQueryDto) {
    return this.doctorsService.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get doctor details by ID (Public)' })
  @ApiResponse({ status: 200, description: 'Doctor details' })
  async findOne(@Param('id') id: string) {
    return this.doctorsService.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Create a new doctor user profile (Admin only)' })
  @ApiResponse({ status: 201, description: 'Doctor account & profile created' })
  async create(@Body() dto: CreateDoctorDto) {
    return this.doctorsService.create(dto);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Update doctor profile details (Admin only)' })
  @ApiResponse({ status: 200, description: 'Doctor updated' })
  async update(@Param('id') id: string, @Body() dto: UpdateDoctorDto) {
    return this.doctorsService.update(id, dto);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Update doctor availability status' })
  @ApiResponse({ status: 200, description: 'Doctor status updated' })
  async updateStatus(@Param('id') id: string, @Body() dto: UpdateDoctorStatusDto) {
    return this.doctorsService.updateStatus(id, dto);
  }
}
