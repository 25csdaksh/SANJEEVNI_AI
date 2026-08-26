import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DischargeService } from './discharge.service';
import { CreateDischargeRequestDto } from './dto/create-discharge-request.dto';
import { ReviewDischargeRequestDto } from './dto/review-discharge-request.dto';
import { CreateDischargeSummaryDto } from './dto/create-discharge-summary.dto';
import { UpdateDischargeSummaryDto } from './dto/update-discharge-summary.dto';
import { UpdateDischargeChecklistDto } from './dto/update-discharge-checklist.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';
import { DischargeRequestStatus, DischargeSummaryStatus } from '@prisma/client';

@ApiTags('Discharge Management & Clinical Discharge Summary')
@ApiBearerAuth()
@Controller()
export class DischargeController {
  constructor(private readonly dischargeService: DischargeService) {}

  // --- DISCHARGE REQUESTS ---
  @Post('discharge/requests')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Create discharge request for an active inpatient' })
  async createDischargeRequest(@Body() dto: CreateDischargeRequestDto, @CurrentUser() user: any) {
    return this.dischargeService.createDischargeRequest(dto, user);
  }

  @Get('discharge/requests')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.RECEPTIONIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get paginated list of discharge requests' })
  async findAllDischargeRequests(
    @Query() query: PaginationQueryDto & { status?: DischargeRequestStatus; doctorId?: string; admissionId?: string },
    @CurrentUser() user: any,
  ) {
    return this.dischargeService.findAllDischargeRequests(query, user);
  }

  @Get('discharge/requests/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Get discharge request details' })
  async findOneDischargeRequest(@Param('id') id: string) {
    return this.dischargeService.findOneDischargeRequest(id);
  }

  @Post('discharge/requests/:id/review')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Mark discharge request UNDER_REVIEW' })
  async reviewRequest(
    @Param('id') id: string,
    @Body() dto: ReviewDischargeRequestDto,
    @CurrentUser() user: any,
  ) {
    return this.dischargeService.reviewRequest(id, dto, user);
  }

  @Post('discharge/requests/:id/approve')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Approve discharge request (transitions admission to DISCHARGE_PENDING)' })
  async approveRequest(
    @Param('id') id: string,
    @Body() dto: ReviewDischargeRequestDto,
    @CurrentUser() user: any,
  ) {
    return this.dischargeService.approveRequest(id, dto, user);
  }

  @Post('discharge/requests/:id/reject')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Reject discharge request' })
  async rejectRequest(
    @Param('id') id: string,
    @Body() dto: ReviewDischargeRequestDto,
    @CurrentUser() user: any,
  ) {
    return this.dischargeService.rejectRequest(id, dto, user);
  }

  // --- DISCHARGE SUMMARIES ---
  @Post('discharge/summaries')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Create draft clinical discharge summary (DS-YYYY-XXXXXX)' })
  @ApiResponse({ status: 201, description: 'Discharge summary created in DRAFT status' })
  async createDischargeSummary(@Body() dto: CreateDischargeSummaryDto, @CurrentUser() user: any) {
    return this.dischargeService.createDischargeSummary(dto, user);
  }

  @Get('discharge/summaries')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get paginated discharge summaries list' })
  async findAllDischargeSummaries(
    @Query() query: PaginationQueryDto & { status?: DischargeSummaryStatus; doctorId?: string; patientId?: string },
    @CurrentUser() user: any,
  ) {
    return this.dischargeService.findAllDischargeSummaries(query, user);
  }

  @Get('discharge/summaries/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get discharge summary by ID' })
  async findOneDischargeSummary(@Param('id') id: string, @CurrentUser() user: any) {
    return this.dischargeService.findOneDischargeSummary(id, user);
  }

  @Get('inpatient/admissions/:admissionId/discharge-summary')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get discharge summary by admission ID' })
  async getSummaryByAdmission(@Param('admissionId') admissionId: string, @CurrentUser() user: any) {
    return this.dischargeService.getSummaryByAdmission(admissionId, user);
  }

  @Patch('discharge/summaries/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Update draft summary or create AMENDED summary' })
  async updateDischargeSummary(
    @Param('id') id: string,
    @Body() dto: UpdateDischargeSummaryDto,
    @CurrentUser() user: any,
  ) {
    return this.dischargeService.updateDischargeSummary(id, dto, user);
  }

  @Post('discharge/summaries/:id/finalize')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Finalize clinical discharge summary (DRAFT -> FINAL)' })
  async finalizeDischargeSummary(@Param('id') id: string, @CurrentUser() user: any) {
    return this.dischargeService.finalizeDischargeSummary(id, user);
  }

  // --- DISCHARGE CHECKLIST ---
  @Get('discharge/checklist/:admissionId')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.NURSE, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Get discharge checklist for admission' })
  async getChecklist(@Param('admissionId') admissionId: string) {
    return this.dischargeService.getChecklist(admissionId);
  }

  @Patch('discharge/checklist/:admissionId')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.NURSE, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Update discharge operational & billing checklist items' })
  async updateChecklist(
    @Param('admissionId') admissionId: string,
    @Body() dto: UpdateDischargeChecklistDto,
    @CurrentUser() user: any,
  ) {
    return this.dischargeService.updateChecklist(admissionId, dto, user);
  }

  // --- FINAL DISCHARGE & ATOMIC BED RELEASE ---
  @Post('discharge/admissions/:admissionId/finalize')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.RECEPTIONIST)
  @ApiOperation({ summary: 'Finalize patient discharge & release bed to AVAILABLE atomically' })
  @ApiResponse({ status: 200, description: 'Patient discharged & bed status set to AVAILABLE' })
  @ApiResponse({ status: 400, description: 'Discharge summary not FINAL or billing uncleared' })
  async finalizeDischarge(@Param('admissionId') admissionId: string, @CurrentUser() user: any) {
    return this.dischargeService.finalizeDischarge(admissionId, user);
  }

  // --- PATIENT DISCHARGE HISTORY ---
  @Get('patients/:patientId/discharges')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get patient historical discharge records' })
  async getPatientDischarges(@Param('patientId') patientId: string, @CurrentUser() user: any) {
    return this.dischargeService.getPatientDischarges(patientId, user);
  }
}
