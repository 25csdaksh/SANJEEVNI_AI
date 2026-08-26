import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RefundPaymentDto {
  @ApiProperty({ example: 100.0, description: 'Amount to refund' })
  @IsNumber()
  @Min(0.01, { message: 'Refund amount must be greater than zero' })
  amount: number;

  @ApiProperty({ example: 'Duplicate payment made by patient via UPI', description: 'Reason for refund' })
  @IsString()
  @IsNotEmpty()
  reason: string;
}
