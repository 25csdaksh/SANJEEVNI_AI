import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NursingNoteType } from '@prisma/client';

export class CreateNursingNoteDto {
  @ApiProperty({ description: 'Admission ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  admissionId: string;

  @ApiProperty({ description: 'Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiPropertyOptional({ enum: NursingNoteType, example: NursingNoteType.CARE_NOTE, description: 'Type of nursing note' })
  @IsEnum(NursingNoteType)
  @IsOptional()
  noteType?: NursingNoteType = NursingNoteType.CARE_NOTE;

  @ApiProperty({ example: 'Patient rested comfortably after IV fluids administration. No signs of distress.', description: 'Clinical note content' })
  @IsString()
  @IsNotEmpty()
  content: string;
}
