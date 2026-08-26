import { IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PrescriptionStatus } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class PrescriptionQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by Patient ID' })
  @IsString()
  @IsOptional()
  patientId?: string;

  @ApiPropertyOptional({ description: 'Filter by Doctor ID' })
  @IsString()
  @IsOptional()
  doctorId?: string;

  @ApiPropertyOptional({ description: 'Filter by Appointment ID' })
  @IsString()
  @IsOptional()
  appointmentId?: string;

  @ApiPropertyOptional({ description: 'Filter by Medical Record ID' })
  @IsString()
  @IsOptional()
  medicalRecordId?: string;

  @ApiPropertyOptional({ enum: PrescriptionStatus, description: 'Filter by prescription status' })
  @IsEnum(PrescriptionStatus)
  @IsOptional()
  status?: PrescriptionStatus;

  @ApiPropertyOptional({ example: '2026-08-01T00:00:00.000Z', description: 'Start range (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-08-31T23:59:59.999Z', description: 'End range (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateTo?: string;
}
