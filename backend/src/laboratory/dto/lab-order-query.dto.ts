import { IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { LabOrderStatus, LabPriority } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class LabOrderQueryDto extends PaginationQueryDto {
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

  @ApiPropertyOptional({ enum: LabOrderStatus, description: 'Filter by lab order status' })
  @IsEnum(LabOrderStatus)
  @IsOptional()
  status?: LabOrderStatus;

  @ApiPropertyOptional({ enum: LabPriority, description: 'Filter by order priority' })
  @IsEnum(LabPriority)
  @IsOptional()
  priority?: LabPriority;

  @ApiPropertyOptional({ example: '2026-08-01T00:00:00.000Z', description: 'Start range (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-08-31T23:59:59.999Z', description: 'End range (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateTo?: string;
}
