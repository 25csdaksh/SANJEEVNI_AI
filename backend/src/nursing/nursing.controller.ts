import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NursingService } from './nursing.service';
import { CreateNursingAssignmentDto } from './dto/create-nursing-assignment.dto';
import { UpdateNursingAssignmentDto } from './dto/update-nursing-assignment.dto';
import { CreateVitalDto } from './dto/create-vital.dto';
import { CreateNursingNoteDto } from './dto/create-nursing-note.dto';
import { UpdateNursingNoteDto } from './dto/update-nursing-note.dto';
import { CreateCareTaskDto } from './dto/create-care-task.dto';
import { CreateMedicationAdminDto } from './dto/create-medication-admin.dto';
import { CreateFluidRecordDto } from './dto/create-fluid-record.dto';
import { CreateHandoverDto } from './dto/create-handover.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';
import { MedicationAdminStatus } from '@prisma/client';

@ApiTags('Nursing & Inpatient Clinical Care Management')
@ApiBearerAuth()
@Controller('nursing')
export class NursingController {
  constructor(private readonly nursingService: NursingService) {}

  // --- NURSING ASSIGNMENTS ---
  @Post('assignments')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Assign nurse to ward/admission shift' })
  async createAssignment(@Body() dto: CreateNursingAssignmentDto, @CurrentUser() user: any) {
    return this.nursingService.createAssignment(dto, user);
  }

  @Get('assignments')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get paginated nursing assignments' })
  async findAllAssignments(
    @Query() query: PaginationQueryDto & { nurseId?: string; wardId?: string; admissionId?: string },
    @CurrentUser() user: any,
  ) {
    return this.nursingService.findAllAssignments(query, user);
  }

  @Get('assignments/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get nursing assignment details' })
  async findOneAssignment(@Param('id') id: string) {
    return this.nursingService.findOneAssignment(id);
  }

  @Patch('assignments/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Update nursing assignment' })
  async updateAssignment(@Param('id') id: string, @Body() dto: UpdateNursingAssignmentDto) {
    return this.nursingService.updateAssignment(id, dto);
  }

  @Post('assignments/:id/complete')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Complete nursing assignment shift' })
  async completeAssignment(@Param('id') id: string) {
    return this.nursingService.completeAssignment(id);
  }

  // --- VITAL SIGNS ---
  @Post('vitals')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Record inpatient vital signs with physiological bounds validation' })
  @ApiResponse({ status: 201, description: 'Vitals recorded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid physiological vitals value' })
  async recordVitals(@Body() dto: CreateVitalDto, @CurrentUser() user: any) {
    return this.nursingService.recordVitals(dto, user);
  }

  @Get('admissions/:admissionId/vitals')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get admission vital signs history' })
  async getAdmissionVitals(@Param('admissionId') admissionId: string, @CurrentUser() user: any) {
    return this.nursingService.getAdmissionVitals(admissionId, user);
  }

  // --- NURSING NOTES ---
  @Post('notes')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Create clinical nursing note' })
  async createNote(@Body() dto: CreateNursingNoteDto, @CurrentUser() user: any) {
    return this.nursingService.createNote(dto, user);
  }

  @Get('notes')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get nursing notes list' })
  async findAllNotes(
    @Query() query: PaginationQueryDto & { admissionId?: string; patientId?: string },
    @CurrentUser() user: any,
  ) {
    return this.nursingService.findAllNotes(query, user);
  }

  @Patch('notes/:id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Amend nursing note content' })
  async updateNote(@Param('id') id: string, @Body() dto: UpdateNursingNoteDto, @CurrentUser() user: any) {
    return this.nursingService.updateNote(id, dto, user);
  }

  // --- CARE TASKS ---
  @Post('tasks')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Create nursing care task' })
  async createTask(@Body() dto: CreateCareTaskDto) {
    return this.nursingService.createTask(dto);
  }

  @Post('tasks/:id/start')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Start care task (PENDING -> IN_PROGRESS)' })
  async startTask(@Param('id') id: string) {
    return this.nursingService.startTask(id);
  }

  @Post('tasks/:id/complete')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Complete care task (IN_PROGRESS -> COMPLETED)' })
  async completeTask(@Param('id') id: string, @CurrentUser() user: any) {
    return this.nursingService.completeTask(id, user);
  }

  @Post('tasks/:id/cancel')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Cancel care task' })
  async cancelTask(@Param('id') id: string) {
    return this.nursingService.cancelTask(id);
  }

  // --- MEDICATION ADMINISTRATION RECORD (MAR) ---
  @Post('medications')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Record medication administration dose' })
  @ApiResponse({ status: 201, description: 'Medication dose recorded' })
  @ApiResponse({ status: 409, description: 'Duplicate medication administration' })
  async recordMedicationAdmin(@Body() dto: CreateMedicationAdminDto, @CurrentUser() user: any) {
    return this.nursingService.recordMedicationAdmin(dto, user);
  }

  @Post('medications/:id/administer')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Mark medication dose as ADMINISTERED' })
  async markAdminister(@Param('id') id: string, @CurrentUser() user: any) {
    return this.nursingService.updateMedicationStatus(id, MedicationAdminStatus.ADMINISTERED, 'Administered to patient', user);
  }

  @Post('medications/:id/missed')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Mark medication dose as MISSED with rationale' })
  async markMissed(@Param('id') id: string, @Body('reason') reason: string, @CurrentUser() user: any) {
    return this.nursingService.updateMedicationStatus(id, MedicationAdminStatus.MISSED, reason || 'Dose missed', user);
  }

  @Post('medications/:id/refused')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Mark medication dose as REFUSED with rationale' })
  async markRefused(@Param('id') id: string, @Body('reason') reason: string, @CurrentUser() user: any) {
    return this.nursingService.updateMedicationStatus(id, MedicationAdminStatus.REFUSED, reason || 'Patient refused dose', user);
  }

  @Post('medications/:id/hold')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Mark medication dose as HELD with rationale' })
  async markHeld(@Param('id') id: string, @Body('reason') reason: string, @CurrentUser() user: any) {
    return this.nursingService.updateMedicationStatus(id, MedicationAdminStatus.HELD, reason || 'Dose held per doctor instructions', user);
  }

  // --- FLUID INTAKE / OUTPUT ---
  @Post('fluids')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Record fluid intake or output volume' })
  async recordFluid(@Body() dto: CreateFluidRecordDto, @CurrentUser() user: any) {
    return this.nursingService.recordFluid(dto, user);
  }

  @Get('admissions/:admissionId/fluids')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get admission fluid intake & output records' })
  async getAdmissionFluids(@Param('admissionId') admissionId: string, @CurrentUser() user: any) {
    return this.nursingService.getAdmissionFluids(admissionId, user);
  }

  // --- SHIFT HANDOVERS ---
  @Post('handovers')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE)
  @ApiOperation({ summary: 'Create nursing shift handover report' })
  async createHandover(@Body() dto: CreateHandoverDto, @CurrentUser() user: any) {
    return this.nursingService.createHandover(dto, user);
  }

  @Get('handovers')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Get nursing shift handovers' })
  async findAllHandovers(@Query() query: PaginationQueryDto & { wardId?: string }, @CurrentUser() user: any) {
    return this.nursingService.findAllHandovers(query, user);
  }

  // --- IPD CLINICAL TIMELINE ---
  @Get('admissions/:admissionId/timeline')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.NURSE, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get aggregated IPD clinical timeline (vitals, notes, tasks, MAR, fluids)' })
  async getIPDClinicalTimeline(@Param('admissionId') admissionId: string, @CurrentUser() user: any) {
    return this.nursingService.getIPDClinicalTimeline(admissionId, user);
  }
}
