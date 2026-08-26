import { IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ConditionAtDischarge } from '@prisma/client';

export class UpdateDischargeSummaryDto {
  @ApiPropertyOptional({ example: 'Updated final diagnosis', description: 'Final diagnosis' })
  @IsString()
  @IsOptional()
  finalDiagnosis?: string;

  @ApiPropertyOptional({ example: 'Updated secondary diagnosis', description: 'Secondary diagnosis' })
  @IsString()
  @IsOptional()
  secondaryDiagnosis?: string;

  @ApiPropertyOptional({ example: 'Amended clinical summary content', description: 'Clinical summary' })
  @IsString()
  @IsOptional()
  clinicalSummary?: string;

  @ApiPropertyOptional({ example: 'Amended treatment summary', description: 'Treatment summary' })
  @IsString()
  @IsOptional()
  treatmentSummary?: string;

  @ApiPropertyOptional({ example: 'Amended procedures', description: 'Procedures summary' })
  @IsString()
  @IsOptional()
  procedureSummary?: string;

  @ApiPropertyOptional({ example: 'Amended lab investigation details', description: 'Investigation summary' })
  @IsString()
  @IsOptional()
  investigationSummary?: string;

  @ApiPropertyOptional({ enum: ConditionAtDischarge, description: 'Condition at discharge' })
  @IsEnum(ConditionAtDischarge)
  @IsOptional()
  conditionAtDischarge?: ConditionAtDischarge;

  @ApiPropertyOptional({ example: 'Updated follow-up instructions', description: 'Follow-up instructions' })
  @IsString()
  @IsOptional()
  followUpInstructions?: string;

  @ApiPropertyOptional({ example: 'Updated diet advice', description: 'Diet advice' })
  @IsString()
  @IsOptional()
  dietAdvice?: string;

  @ApiPropertyOptional({ example: 'Updated activity advice', description: 'Activity advice' })
  @IsString()
  @IsOptional()
  activityAdvice?: string;

  @ApiPropertyOptional({ example: 'Updated warning signs', description: 'Warning signs' })
  @IsString()
  @IsOptional()
  warningSigns?: string;

  @ApiPropertyOptional({ example: 'Reason for clinical amendment', description: 'Discharge notes / Amendment reason' })
  @IsString()
  @IsOptional()
  dischargeNotes?: string;

  @ApiPropertyOptional({ description: 'Discharge date' })
  @IsISO8601()
  @IsOptional()
  dischargeDate?: string;
}
