import { ArrayMinSize, IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LabPriority } from '@prisma/client';

export class LabOrderItemInputDto {
  @ApiProperty({ description: 'Target Lab Test ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  labTestId: string;
}

export class CreateLabOrderDto {
  @ApiProperty({ description: 'Target Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiProperty({ description: 'Ordering Doctor ID (UUID)' })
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

  @ApiPropertyOptional({ enum: LabPriority, default: LabPriority.ROUTINE, description: 'Order priority (ROUTINE, URGENT, STAT)' })
  @IsEnum(LabPriority)
  @IsOptional()
  priority?: LabPriority = LabPriority.ROUTINE;

  @ApiPropertyOptional({ example: 'Rule out anemia and check electrolyte balance', description: 'Clinical indications/notes' })
  @IsString()
  @IsOptional()
  clinicalNotes?: string;

  @ApiProperty({ type: [LabOrderItemInputDto], description: 'List of lab tests to order' })
  @IsArray()
  @ArrayMinSize(1, { message: 'Lab order must contain at least one lab test' })
  @ValidateNested({ each: true })
  @Type(() => LabOrderItemInputDto)
  tests: LabOrderItemInputDto[];
}
