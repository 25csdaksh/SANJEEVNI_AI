import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { NursingNoteType } from '@prisma/client';

export class UpdateNursingNoteDto {
  @ApiPropertyOptional({ enum: NursingNoteType, description: 'Note type' })
  @IsEnum(NursingNoteType)
  @IsOptional()
  noteType?: NursingNoteType;

  @ApiPropertyOptional({ example: 'Amended clinical note content', description: 'Updated content' })
  @IsString()
  @IsOptional()
  content?: string;
}
