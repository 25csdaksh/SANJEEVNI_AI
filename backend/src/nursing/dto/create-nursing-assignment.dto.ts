import { IsEnum, IsISO8601, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ShiftType } from '@prisma/client';

export class CreateNursingAssignmentDto {
  @ApiProperty({ description: 'Active Admission ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  admissionId: string;

  @ApiProperty({ description: 'Nurse User ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  nurseId: string;

  @ApiProperty({ description: 'Ward ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  wardId: string;

  @ApiProperty({ enum: ShiftType, example: ShiftType.MORNING, description: 'Work shift' })
  @IsEnum(ShiftType)
  @IsNotEmpty()
  shift: ShiftType;

  @ApiProperty({ example: '2026-08-27T08:00:00.000Z', description: 'Shift start time (ISO 8601)' })
  @IsISO8601()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ example: '2026-08-27T16:00:00.000Z', description: 'Shift end time (ISO 8601)' })
  @IsISO8601()
  @IsNotEmpty()
  endTime: string;
}
