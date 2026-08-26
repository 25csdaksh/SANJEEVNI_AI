import { IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VitalSignsDto } from './vital-signs.dto';

export class CreateMedicalRecordDto {
  @ApiProperty({ description: 'Target Appointment ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  appointmentId: string;

  @ApiProperty({ example: 'Severe headache and dizziness for 2 days', description: 'Primary chief complaint' })
  @IsString()
  @IsNotEmpty()
  chiefComplaint: string;

  @ApiPropertyOptional({ example: 'Fever, fatigue, sensitivity to light', description: 'Clinical symptoms description' })
  @IsString()
  @IsOptional()
  symptoms?: string;

  @ApiPropertyOptional({ example: 'Patient appears alert and oriented', description: 'Detailed doctor clinical examination notes' })
  @IsString()
  @IsOptional()
  clinicalNotes?: string;

  @ApiPropertyOptional({ example: 'Acute Migraine / Tension Headache', description: 'Primary diagnosis summary' })
  @IsString()
  @IsOptional()
  diagnosisSummary?: string;

  @ApiPropertyOptional({ example: 'Prescribed rest, hydration, and follow-up in 3 days', description: 'Treatment and care plan notes' })
  @IsString()
  @IsOptional()
  treatmentNotes?: string;

  @ApiPropertyOptional({ example: 'Follow-up visit recommended if symptoms persist beyond 72 hours', description: 'Follow-up instructions' })
  @IsString()
  @IsOptional()
  followUpNotes?: string;

  @ApiPropertyOptional({ type: VitalSignsDto, description: 'Patient vital signs measurement' })
  @ValidateNested()
  @Type(() => VitalSignsDto)
  @IsOptional()
  vitalSigns?: VitalSignsDto;
}
