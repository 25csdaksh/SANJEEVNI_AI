import { IsISO8601, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateAdmissionDto {
  @ApiPropertyOptional({ description: 'Reassign Doctor ID (UUID)' })
  @IsString()
  @IsOptional()
  doctorId?: string;

  @ApiPropertyOptional({ example: 'Updated diagnosis summary', description: 'Diagnosis' })
  @IsString()
  @IsOptional()
  diagnosis?: string;

  @ApiPropertyOptional({ example: '2026-09-10T12:00:00.000Z', description: 'Updated expected discharge date' })
  @IsISO8601()
  @IsOptional()
  expectedDischargeDate?: string;

  @ApiPropertyOptional({ example: 'Updated clinical notes', description: 'Notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
