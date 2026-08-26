import { IsEnum, IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AppointmentType } from '@prisma/client';

export class CreateAppointmentDto {
  @ApiProperty({ description: 'Target Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiProperty({ description: 'Target Doctor ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  doctorId: string;

  @ApiProperty({ description: 'Associated Department ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  departmentId: string;

  @ApiProperty({ example: '2026-09-01T10:00:00.000Z', description: 'ISO 8601 scheduled start timestamp' })
  @IsISO8601()
  @IsNotEmpty()
  scheduledStart: string;

  @ApiProperty({ example: '2026-09-01T10:30:00.000Z', description: 'ISO 8601 scheduled end timestamp' })
  @IsISO8601()
  @IsNotEmpty()
  scheduledEnd: string;

  @ApiPropertyOptional({ enum: AppointmentType, default: AppointmentType.IN_PERSON, description: 'Appointment type' })
  @IsEnum(AppointmentType)
  @IsOptional()
  type?: AppointmentType = AppointmentType.IN_PERSON;

  @ApiPropertyOptional({ example: 'Routine health checkup', description: 'Reason for appointment' })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({ example: 'Patient requested morning slot', description: 'Internal clinical/reception notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
