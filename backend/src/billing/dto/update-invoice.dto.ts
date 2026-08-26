import { IsISO8601, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateInvoiceDto {
  @ApiPropertyOptional({ example: 20.0, description: 'Updated invoice discount amount' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discountAmount?: number;

  @ApiPropertyOptional({ example: 10.0, description: 'Updated invoice tax amount' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  taxAmount?: number;

  @ApiPropertyOptional({ example: '2026-10-15T23:59:59.000Z', description: 'Updated due date' })
  @IsISO8601()
  @IsOptional()
  dueAt?: string;

  @ApiPropertyOptional({ example: 'Updated notes', description: 'Invoice notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
