import { IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { MedicalRecordStatus } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class MedicalRecordQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by Patient ID' })
  @IsString()
  @IsOptional()
  patientId?: string;

  @ApiPropertyOptional({ description: 'Filter by Doctor ID' })
  @IsString()
  @IsOptional()
  doctorId?: string;

  @ApiPropertyOptional({ enum: MedicalRecordStatus, description: 'Filter by record status' })
  @IsEnum(MedicalRecordStatus)
  @IsOptional()
  status?: MedicalRecordStatus;

  @ApiPropertyOptional({ example: '2026-08-01T00:00:00.000Z', description: 'Start range (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-08-31T23:59:59.999Z', description: 'End range (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateTo?: string;
}
