import { IsEnum, IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ConditionAtDischarge } from '@prisma/client';

export class CreateDischargeSummaryDto {
  @ApiProperty({ description: 'Admission ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  admissionId: string;

  @ApiProperty({ example: 'Acute Appendicitis', description: 'Admission reason / Chief complaint' })
  @IsString()
  @IsNotEmpty()
  admissionReason: string;

  @ApiProperty({ example: 'Acute Suppurative Appendicitis K35.80', description: 'Final diagnosis' })
  @IsString()
  @IsNotEmpty()
  finalDiagnosis: string;

  @ApiPropertyOptional({ example: 'Hypertension I10', description: 'Secondary diagnosis' })
  @IsString()
  @IsOptional()
  secondaryDiagnosis?: string;

  @ApiProperty({ example: 'Patient admitted with acute RLQ abdominal pain and fever. Underwent uncomplicated laparoscopic appendectomy.', description: 'Clinical summary' })
  @IsString()
  @IsNotEmpty()
  clinicalSummary: string;

  @ApiProperty({ example: 'Laparoscopic appendectomy performed under GA. IV antibiotics and analgesics administered post-operatively.', description: 'Treatment summary' })
  @IsString()
  @IsNotEmpty()
  treatmentSummary: string;

  @ApiPropertyOptional({ example: 'Laparoscopic Appendectomy on 2026-08-25', description: 'Procedures summary' })
  @IsString()
  @IsOptional()
  procedureSummary?: string;

  @ApiPropertyOptional({ example: 'WBC 12.5 -> 7.2. Ultrasound abdomen confirmed acute appendicitis.', description: 'Lab investigation summary' })
  @IsString()
  @IsOptional()
  investigationSummary?: string;

  @ApiPropertyOptional({ example: 'Patient recovered well post-surgery with active ambulation and oral diet tolerance.', description: 'Hospital course' })
  @IsString()
  @IsOptional()
  hospitalCourse?: string;

  @ApiPropertyOptional({ enum: ConditionAtDischarge, example: ConditionAtDischarge.IMPROVED, description: 'Condition at discharge' })
  @IsEnum(ConditionAtDischarge)
  @IsOptional()
  conditionAtDischarge?: ConditionAtDischarge = ConditionAtDischarge.IMPROVED;

  @ApiPropertyOptional({ example: 'Follow-up OPD visit in 7 days for suture removal', description: 'Follow-up instructions' })
  @IsString()
  @IsOptional()
  followUpInstructions?: string;

  @ApiPropertyOptional({ example: 'Light bland diet, high fiber, drink 2.5L fluids daily', description: 'Diet advice' })
  @IsString()
  @IsOptional()
  dietAdvice?: string;

  @ApiPropertyOptional({ example: 'Avoid heavy lifting > 5kg for 4 weeks', description: 'Activity advice' })
  @IsString()
  @IsOptional()
  activityAdvice?: string;

  @ApiPropertyOptional({ example: 'Report immediately if fever > 38.5°C, severe abdominal pain, or wound discharge occurs', description: 'Warning signs / Red flags' })
  @IsString()
  @IsOptional()
  warningSigns?: string;

  @ApiPropertyOptional({ example: 'Discharged in stable condition with home prescription', description: 'Discharge notes' })
  @IsString()
  @IsOptional()
  dischargeNotes?: string;

  @ApiPropertyOptional({ example: '2026-08-27T12:00:00.000Z', description: 'Actual discharge date (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dischargeDate?: string;
}
