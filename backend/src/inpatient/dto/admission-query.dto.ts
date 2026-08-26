import { IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AdmissionStatus, AdmissionType } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class AdmissionQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: AdmissionStatus, description: 'Filter by admission status' })
  @IsEnum(AdmissionStatus)
  @IsOptional()
  status?: AdmissionStatus;

  @ApiPropertyOptional({ enum: AdmissionType, description: 'Filter by admission type' })
  @IsEnum(AdmissionType)
  @IsOptional()
  admissionType?: AdmissionType;

  @ApiPropertyOptional({ description: 'Filter by Patient ID' })
  @IsString()
  @IsOptional()
  patientId?: string;

  @ApiPropertyOptional({ description: 'Filter by Doctor ID' })
  @IsString()
  @IsOptional()
  doctorId?: string;

  @ApiPropertyOptional({ description: 'Filter by Ward ID' })
  @IsString()
  @IsOptional()
  wardId?: string;

  @ApiPropertyOptional({ description: 'Filter by Room ID' })
  @IsString()
  @IsOptional()
  roomId?: string;

  @ApiPropertyOptional({ description: 'Filter by Bed ID' })
  @IsString()
  @IsOptional()
  bedId?: string;

  @ApiPropertyOptional({ example: '2026-08-01T00:00:00.000Z', description: 'Filter admission date from' })
  @IsISO8601()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-08-31T23:59:59.000Z', description: 'Filter admission date to' })
  @IsISO8601()
  @IsOptional()
  dateTo?: string;
}
