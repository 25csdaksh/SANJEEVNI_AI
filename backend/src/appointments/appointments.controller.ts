import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { AppointmentQueryDto } from './dto/appointment-query.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleType } from '../common/constants/roles.enum';

@ApiTags('Appointment Management')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Book/Create a new appointment' })
  @ApiResponse({ status: 201, description: 'Appointment created successfully' })
  @ApiResponse({ status: 409, description: 'Doctor slot conflict / double-booking prevented' })
  async create(@Body() dto: CreateAppointmentDto, @CurrentUser() user: any) {
    return this.appointmentsService.create(dto, user);
  }

  @Get()
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get list of appointments with search, filtering & pagination' })
  @ApiResponse({ status: 200, description: 'Paginated list of appointments' })
  async findAll(@Query() query: AppointmentQueryDto, @CurrentUser() user: any) {
    return this.appointmentsService.findAll(query, user);
  }

  @Get(':id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR, RoleType.PATIENT)
  @ApiOperation({ summary: 'Get appointment details by ID' })
  @ApiResponse({ status: 200, description: 'Appointment details' })
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.appointmentsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Update appointment details (reason, notes, type)' })
  @ApiResponse({ status: 200, description: 'Appointment updated successfully' })
  async update(@Param('id') id: string, @Body() dto: UpdateAppointmentDto, @CurrentUser() user: any) {
    return this.appointmentsService.update(id, dto, user);
  }

  @Post(':id/confirm')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Confirm a PENDING appointment' })
  @ApiResponse({ status: 200, description: 'Appointment confirmed' })
  async confirm(@Param('id') id: string, @CurrentUser() user: any) {
    return this.appointmentsService.confirm(id, user);
  }

  @Post(':id/cancel')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Cancel an appointment with cancellation reason' })
  @ApiResponse({ status: 200, description: 'Appointment cancelled' })
  async cancel(@Param('id') id: string, @Body() dto: CancelAppointmentDto, @CurrentUser() user: any) {
    return this.appointmentsService.cancel(id, dto, user);
  }

  @Post(':id/reschedule')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.PATIENT)
  @ApiOperation({ summary: 'Reschedule an appointment to a new slot' })
  @ApiResponse({ status: 200, description: 'Appointment rescheduled successfully' })
  @ApiResponse({ status: 409, description: 'New slot conflict' })
  async reschedule(@Param('id') id: string, @Body() dto: RescheduleAppointmentDto, @CurrentUser() user: any) {
    return this.appointmentsService.reschedule(id, dto, user);
  }

  @Post(':id/complete')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Mark an appointment as COMPLETED' })
  @ApiResponse({ status: 200, description: 'Appointment marked completed' })
  async complete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.appointmentsService.complete(id, user);
  }

  @Post(':id/no-show')
  @Roles(RoleType.SUPER_ADMIN, RoleType.ADMIN, RoleType.RECEPTIONIST, RoleType.DOCTOR)
  @ApiOperation({ summary: 'Mark an appointment as NO_SHOW' })
  @ApiResponse({ status: 200, description: 'Appointment marked as no-show' })
  async noShow(@Param('id') id: string, @CurrentUser() user: any) {
    return this.appointmentsService.noShow(id, user);
  }
}
