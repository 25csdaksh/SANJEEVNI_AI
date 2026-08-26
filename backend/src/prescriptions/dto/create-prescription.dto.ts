import { ArrayMinSize, IsArray, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreatePrescriptionItemDto } from './create-prescription-item.dto';

export class CreatePrescriptionDto {
  @ApiProperty({ description: 'Target Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiProperty({ description: 'Target Doctor ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  doctorId: string;

  @ApiProperty({ description: 'Associated Appointment ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  appointmentId: string;

  @ApiProperty({ description: 'Associated Medical Consultation Record ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  medicalRecordId: string;

  @ApiPropertyOptional({ example: 'Patient should drink plenty of fluids and rest', description: 'General prescription notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ type: [CreatePrescriptionItemDto], description: 'List of prescribed medicine items' })
  @IsArray()
  @ArrayMinSize(1, { message: 'Prescription must contain at least one medicine item' })
  @ValidateNested({ each: true })
  @Type(() => CreatePrescriptionItemDto)
  items: CreatePrescriptionItemDto[];
}
