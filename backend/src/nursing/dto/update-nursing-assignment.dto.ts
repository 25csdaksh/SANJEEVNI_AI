import { IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AssignmentStatus, ShiftType } from '@prisma/client';

export class UpdateNursingAssignmentDto {
  @ApiPropertyOptional({ enum: ShiftType, description: 'Shift' })
  @IsEnum(ShiftType)
  @IsOptional()
  shift?: ShiftType;

  @ApiPropertyOptional({ enum: AssignmentStatus, description: 'Assignment status' })
  @IsEnum(AssignmentStatus)
  @IsOptional()
  status?: AssignmentStatus;

  @ApiPropertyOptional({ description: 'Shift start time' })
  @IsISO8601()
  @IsOptional()
  startTime?: string;

  @ApiPropertyOptional({ description: 'Shift end time' })
  @IsISO8601()
  @IsOptional()
  endTime?: string;
}
