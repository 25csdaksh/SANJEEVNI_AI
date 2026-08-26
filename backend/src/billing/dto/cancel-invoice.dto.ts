import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CancelInvoiceDto {
  @ApiProperty({ example: 'Incorrect service charges billed by receptionist', description: 'Cancellation reason' })
  @IsString()
  @IsNotEmpty()
  cancellationReason: string;
}
