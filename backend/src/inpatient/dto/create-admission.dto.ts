import { IsEnum, IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AdmissionType } from '@prisma/client';

export class CreateAdmissionDto {
  @ApiProperty({ description: 'Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiProperty({ description: 'Attending Doctor ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  doctorId: string;

  @ApiProperty({ description: 'Department ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  departmentId: string;

  @ApiProperty({ description: 'Ward ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  wardId: string;

  @ApiProperty({ description: 'Room ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  roomId: string;

  @ApiProperty({ description: 'Available Bed ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  bedId: string;

  @ApiPropertyOptional({ enum: AdmissionType, example: AdmissionType.ELECTIVE, description: 'Type of admission' })
  @IsEnum(AdmissionType)
  @IsOptional()
  admissionType?: AdmissionType = AdmissionType.ELECTIVE;

  @ApiProperty({ example: 'Acute appendicitis requiring emergency appendectomy', description: 'Reason for admission' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ example: 'Appendicitis K35.80', description: 'Preliminary clinical diagnosis' })
  @IsString()
  @IsOptional()
  diagnosis?: string;

  @ApiPropertyOptional({ example: '2026-09-05T12:00:00.000Z', description: 'Expected discharge date' })
  @IsISO8601()
  @IsOptional()
  expectedDischargeDate?: string;

  @ApiPropertyOptional({ example: 'Patient admitted under Dr. Smith', description: 'Admission notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
