import { IsEnum, IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskPriority } from '@prisma/client';

export class CreateCareTaskDto {
  @ApiProperty({ description: 'Admission ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  admissionId: string;

  @ApiProperty({ description: 'Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiPropertyOptional({ description: 'Assigned Nurse User ID (UUID)' })
  @IsString()
  @IsOptional()
  assignedToId?: string;

  @ApiProperty({ example: 'Wound Dressing Change', description: 'Task title' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ example: 'Inspect surgical incision and apply sterile dressing', description: 'Task description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: TaskPriority, example: TaskPriority.MEDIUM, description: 'Task priority' })
  @IsEnum(TaskPriority)
  @IsOptional()
  priority?: TaskPriority = TaskPriority.MEDIUM;

  @ApiPropertyOptional({ example: '2026-08-27T10:00:00.000Z', description: 'Scheduled execution time (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  scheduledAt?: string;
}
