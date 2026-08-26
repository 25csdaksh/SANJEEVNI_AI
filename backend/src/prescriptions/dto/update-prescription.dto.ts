import { IsArray, IsEnum, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PrescriptionStatus } from '@prisma/client';
import { CreatePrescriptionItemDto } from './create-prescription-item.dto';

export class UpdatePrescriptionDto {
  @ApiPropertyOptional({ example: 'Amended prescription notes', description: 'Updated prescription notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ enum: PrescriptionStatus, description: 'Prescription status (ACTIVE, COMPLETED, CANCELLED)' })
  @IsEnum(PrescriptionStatus)
  @IsOptional()
  status?: PrescriptionStatus;

  @ApiPropertyOptional({ type: [CreatePrescriptionItemDto], description: 'Updated list of prescribed medicine items' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePrescriptionItemDto)
  @IsOptional()
  items?: CreatePrescriptionItemDto[];
}
