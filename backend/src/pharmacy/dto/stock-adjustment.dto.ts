import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum StockAdjustmentReason {
  DAMAGE = 'DAMAGE',
  EXPIRY = 'EXPIRY',
  LOSS = 'LOSS',
  CORRECTION = 'CORRECTION',
  RETURN = 'RETURN',
  OTHER = 'OTHER',
}

export class StockAdjustmentDto {
  @ApiProperty({ description: 'Medicine ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  medicineId: string;

  @ApiProperty({ description: 'Batch ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  batchId: string;

  @ApiProperty({ example: -5, description: 'Quantity change (positive for increase, negative for deduction)' })
  @IsInt()
  @IsNotEmpty()
  quantity: number;

  @ApiProperty({ enum: StockAdjustmentReason, example: StockAdjustmentReason.DAMAGE, description: 'Reason for adjustment' })
  @IsEnum(StockAdjustmentReason)
  @IsNotEmpty()
  adjustmentReason: StockAdjustmentReason;

  @ApiPropertyOptional({ example: 'Damaged during shelf reorganization', description: 'Adjustment notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
