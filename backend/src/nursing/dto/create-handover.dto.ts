import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ShiftType } from '@prisma/client';

export class CreateHandoverDto {
  @ApiProperty({ description: 'Ward ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  wardId: string;

  @ApiProperty({ description: 'Receiving Nurse User ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  toNurseId: string;

  @ApiProperty({ enum: ShiftType, example: ShiftType.MORNING, description: 'Shift being handed over' })
  @IsEnum(ShiftType)
  @IsNotEmpty()
  shift: ShiftType;

  @ApiProperty({ example: 'All 15 general ward patients stable. Bed 4 post-op patient monitored every 2h.', description: 'Shift handover summary' })
  @IsString()
  @IsNotEmpty()
  summary: string;

  @ApiPropertyOptional({ example: 'Bed 8 patient spiked 38.5°C fever at 14:30. Blood cultures drawn.', description: 'Critical notes' })
  @IsString()
  @IsOptional()
  criticalNotes?: string;

  @ApiPropertyOptional({ example: 'Bed 12 wound dressing due at 18:00.', description: 'Pending care tasks' })
  @IsString()
  @IsOptional()
  pendingTasks?: string;
}
