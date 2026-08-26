import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class CreatePaymentDto {
  @ApiProperty({ example: 250.0, description: 'Payment amount' })
  @IsNumber()
  @Min(0.01, { message: 'Payment amount must be greater than zero' })
  amount: number;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.UPI, description: 'Payment method' })
  @IsEnum(PaymentMethod)
  @IsNotEmpty()
  method: PaymentMethod;

  @ApiPropertyOptional({ example: 'TXN-998877665544', description: 'Transaction ID / Cheque Number / Reference' })
  @IsString()
  @IsOptional()
  transactionReference?: string;

  @ApiPropertyOptional({ example: 'Paid via Google Pay at reception counter', description: 'Payment notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
