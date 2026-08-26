import { IsEnum, IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MedicationAdminStatus } from '@prisma/client';

export class CreateMedicationAdminDto {
  @ApiProperty({ description: 'Prescription Item ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  prescriptionItemId: string;

  @ApiProperty({ description: 'Admission ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  admissionId: string;

  @ApiProperty({ description: 'Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiProperty({ example: '2026-08-27T08:00:00.000Z', description: 'Scheduled administration time (ISO 8601)' })
  @IsISO8601()
  @IsNotEmpty()
  scheduledAt: string;

  @ApiPropertyOptional({ enum: MedicationAdminStatus, example: MedicationAdminStatus.ADMINISTERED, description: 'Administration status' })
  @IsEnum(MedicationAdminStatus)
  @IsOptional()
  status?: MedicationAdminStatus = MedicationAdminStatus.ADMINISTERED;

  @ApiPropertyOptional({ example: '500 mg', description: 'Administered dose' })
  @IsString()
  @IsOptional()
  dose?: string;

  @ApiPropertyOptional({ example: 'Oral', description: 'Administration route' })
  @IsString()
  @IsOptional()
  route?: string;

  @ApiPropertyOptional({ example: 'Patient refused medication due to nausea', description: 'Reason for Missed/Refused/Held' })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({ example: 'Administered after meals as instructed', description: 'Notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
