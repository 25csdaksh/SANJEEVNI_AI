import { IsEnum, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { MedicalRecordStatus } from '@prisma/client';
import { VitalSignsDto } from './vital-signs.dto';

export class UpdateMedicalRecordDto {
  @ApiPropertyOptional({ example: 'Updated chief complaint', description: 'Updated chief complaint' })
  @IsString()
  @IsOptional()
  chiefComplaint?: string;

  @ApiPropertyOptional({ example: 'Updated symptoms description', description: 'Updated symptoms' })
  @IsString()
  @IsOptional()
  symptoms?: string;

  @ApiPropertyOptional({ example: 'Amended clinical notes following lab review', description: 'Updated clinical notes' })
  @IsString()
  @IsOptional()
  clinicalNotes?: string;

  @ApiPropertyOptional({ example: 'Updated diagnosis summary', description: 'Updated diagnosis' })
  @IsString()
  @IsOptional()
  diagnosisSummary?: string;

  @ApiPropertyOptional({ example: 'Updated treatment notes', description: 'Updated treatment notes' })
  @IsString()
  @IsOptional()
  treatmentNotes?: string;

  @ApiPropertyOptional({ example: 'Updated follow-up instructions', description: 'Updated follow-up notes' })
  @IsString()
  @IsOptional()
  followUpNotes?: string;

  @ApiPropertyOptional({ enum: MedicalRecordStatus, description: 'Medical record status (FINAL, AMENDED)' })
  @IsEnum(MedicalRecordStatus)
  @IsOptional()
  status?: MedicalRecordStatus;

  @ApiPropertyOptional({ type: VitalSignsDto, description: 'Updated vital signs' })
  @ValidateNested()
  @Type(() => VitalSignsDto)
  @IsOptional()
  vitalSigns?: VitalSignsDto;
}
