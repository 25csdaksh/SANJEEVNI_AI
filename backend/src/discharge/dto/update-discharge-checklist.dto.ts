import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateDischargeChecklistDto {
  @ApiPropertyOptional({ example: true, description: 'Clinical summary written & signed' })
  @IsBoolean()
  @IsOptional()
  clinicalSummaryDone?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Final ICD/clinical diagnosis confirmed' })
  @IsBoolean()
  @IsOptional()
  finalDiagnosisDone?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Medication & prescription instructions given to patient' })
  @IsBoolean()
  @IsOptional()
  medicationInstructionsDone?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Follow-up appointment & instructions confirmed' })
  @IsBoolean()
  @IsOptional()
  followUpInstructionsDone?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Lab & imaging results reviewed' })
  @IsBoolean()
  @IsOptional()
  labReviewDone?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Billing / Finance invoice cleared or approved' })
  @IsBoolean()
  @IsOptional()
  billingCleared?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Patient / Family discharge education completed' })
  @IsBoolean()
  @IsOptional()
  patientEducationDone?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Personal belongings returned & verified' })
  @IsBoolean()
  @IsOptional()
  belongingsChecked?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Bed release ready for housekeeping' })
  @IsBoolean()
  @IsOptional()
  bedReleaseReady?: boolean;

  @ApiPropertyOptional({ example: 'All operational discharge checks complete', description: 'Notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
