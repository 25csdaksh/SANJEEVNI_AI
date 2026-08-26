import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { InpatientService } from './inpatient.service';
import { CreateWardDto } from './dto/create-ward.dto';
import { UpdateWardDto } from './dto/update-ward.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { CreateBedDto } from './dto/create-bed.dto';
import { UpdateBedDto } from './dto/update-bed.dto';
import { CreateAdmissionDto } from './dto/create-admission.dto';
import { UpdateAdmissionDto } from './dto/update-admission.dto';
import { AdmissionQueryDto } from './dto/admission-query.dto';
import { TransferAdmissionDto } from './dto/transfer-admission.dto';
import { DischargeAdmissionDto } from './dto/discharge-admission.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';
import { RoomType, WardType } from '@prisma/client';

@ApiTags('Inpatient Admission, Ward, Room & Bed Management')
@ApiBearerAuth()
@Controller()
export class InpatientController {
  constructor(private readonly inpatientService: InpatientService) {}

  // --- WARDS ---
  @Get('inpatient/wards')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get list of hospital wards' })
  async findAllWards(@Query() query: PaginationQueryDto) {
    return this.inpatientService.findAllWards(query);
  }

  @Get('inpatient/wards/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get ward details with rooms and beds' })
  async findOneWard(@Param('id') id: string) {
    return this.inpatientService.findOneWard(id);
  }

  @Post('inpatient/wards')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Create a new ward (Admin)' })
  async createWard(@Body() dto: CreateWardDto) {
    return this.inpatientService.createWard(dto);
  }

  @Patch('inpatient/wards/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Update ward details (Admin)' })
  async updateWard(@Param('id') id: string, @Body() dto: UpdateWardDto) {
    return this.inpatientService.updateWard(id, dto);
  }

  // --- ROOMS ---
  @Get('inpatient/rooms')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get rooms list with optional ward filter' })
  async findAllRooms(@Query('wardId') wardId?: string, @Query() query?: PaginationQueryDto) {
    return this.inpatientService.findAllRooms(wardId, query);
  }

  @Post('inpatient/rooms')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Create a new room in a ward (Admin)' })
  async createRoom(@Body() dto: CreateRoomDto) {
    return this.inpatientService.createRoom(dto);
  }

  @Patch('inpatient/rooms/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Update room details (Admin)' })
  async updateRoom(@Param('id') id: string, @Body() dto: UpdateRoomDto) {
    return this.inpatientService.updateRoom(id, dto);
  }

  // --- BEDS & AVAILABLE BEDS ---
  @Get('inpatient/beds/available')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get available beds for admission allocation' })
  async getAvailableBeds(
    @Query('wardId') wardId?: string,
    @Query('roomId') roomId?: string,
    @Query('wardType') wardType?: WardType,
    @Query('roomType') roomType?: RoomType,
  ) {
    return this.inpatientService.getAvailableBeds(wardId, roomId, wardType, roomType);
  }

  @Post('inpatient/beds')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN)
  @ApiOperation({ summary: 'Create a new bed in a room (Admin)' })
  async createBed(@Body() dto: CreateBedDto) {
    return this.inpatientService.createBed(dto);
  }

  @Patch('inpatient/beds/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Update bed status (Admin/Receptionist)' })
  async updateBed(@Param('id') id: string, @Body() dto: UpdateBedDto) {
    return this.inpatientService.updateBed(id, dto);
  }

  // --- ADMISSIONS & CENSUS ---
  @Post('inpatient/admissions')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Admit patient & allocate bed atomically' })
  @ApiResponse({ status: 201, description: 'Patient admitted & bed set to OCCUPIED' })
  @ApiResponse({ status: 409, description: 'Patient already admitted or bed unavailable' })
  async createAdmission(@Body() dto: CreateAdmissionDto, @CurrentUser() user: any) {
    return this.inpatientService.createAdmission(dto, user);
  }

  @Get('inpatient/current')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get current active inpatient census list' })
  async getCurrentInpatients(@Query() query: PaginationQueryDto) {
    return this.inpatientService.getCurrentInpatients(query);
  }

  @Get('inpatient/admissions')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get paginated list of inpatient admissions' })
  async findAllAdmissions(@Query() query: AdmissionQueryDto, @CurrentUser() user: any) {
    return this.inpatientService.findAllAdmissions(query, user);
  }

  @Get('inpatient/admissions/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get admission details with bed transfer history' })
  async findOneAdmission(@Param('id') id: string, @CurrentUser() user: any) {
    return this.inpatientService.findOneAdmission(id, user);
  }

  @Patch('inpatient/admissions/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Update admission details (Doctor/Receptionist/Admin)' })
  async updateAdmission(
    @Param('id') id: string,
    @Body() dto: UpdateAdmissionDto,
    @CurrentUser() user: any,
  ) {
    return this.inpatientService.updateAdmission(id, dto, user);
  }

  @Post('inpatient/admissions/:id/transfer')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Transfer patient to new bed & log bed transfer history' })
  async transferBed(
    @Param('id') id: string,
    @Body() dto: TransferAdmissionDto,
    @CurrentUser() user: any,
  ) {
    return this.inpatientService.transferBed(id, dto, user);
  }

  @Post('inpatient/admissions/:id/discharge')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Initiate patient discharge & release bed to AVAILABLE' })
  async discharge(
    @Param('id') id: string,
    @Body() dto: DischargeAdmissionDto,
    @CurrentUser() user: any,
  ) {
    return this.inpatientService.discharge(id, dto, user);
  }

  @Get('patients/:patientId/admissions')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get patient admission history' })
  async getPatientAdmissions(
    @Param('patientId') patientId: string,
    @Query() query: AdmissionQueryDto,
    @CurrentUser() user: any,
  ) {
    return this.inpatientService.getPatientAdmissions(patientId, query, user);
  }
}
