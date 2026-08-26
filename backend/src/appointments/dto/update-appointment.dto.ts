import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AppointmentType } from '@prisma/client';

export class UpdateAppointmentDto {
  @ApiPropertyOptional({ enum: AppointmentType, description: 'Updated appointment type' })
  @IsEnum(AppointmentType)
  @IsOptional()
  type?: AppointmentType;

  @ApiPropertyOptional({ example: 'Updated consultation reason', description: 'Reason for appointment' })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({ example: 'Updated clinical notes', description: 'Internal clinical notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
