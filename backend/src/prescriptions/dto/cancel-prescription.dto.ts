import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CancelPrescriptionDto {
  @ApiProperty({ example: 'Patient developed allergic reaction to prescribed medication', description: 'Reason for prescription cancellation' })
  @IsString()
  @IsNotEmpty()
  cancellationReason: string;
}
