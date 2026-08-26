import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CancelLabOrderDto {
  @ApiProperty({ example: 'Test order cancelled due to clinical change by doctor', description: 'Reason for cancellation' })
  @IsString()
  @IsNotEmpty()
  cancellationReason: string;
}
