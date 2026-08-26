import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CancelAppointmentDto {
  @ApiProperty({ example: 'Patient had a personal emergency', description: 'Reason for cancellation' })
  @IsString()
  @IsNotEmpty()
  cancellationReason: string;
}
