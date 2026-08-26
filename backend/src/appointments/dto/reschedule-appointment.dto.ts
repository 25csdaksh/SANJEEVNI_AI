import { IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RescheduleAppointmentDto {
  @ApiProperty({ example: '2026-09-02T14:00:00.000Z', description: 'New ISO 8601 scheduled start' })
  @IsISO8601()
  @IsNotEmpty()
  newScheduledStart: string;

  @ApiProperty({ example: '2026-09-02T14:30:00.000Z', description: 'New ISO 8601 scheduled end' })
  @IsISO8601()
  @IsNotEmpty()
  newScheduledEnd: string;

  @ApiPropertyOptional({ example: 'Doctor unavailable at previous time', description: 'Reason for rescheduling' })
  @IsString()
  @IsOptional()
  reason?: string;
}
