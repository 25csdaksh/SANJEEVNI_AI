import { ArrayMinSize, IsArray, IsISO8601, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PurchaseItemInputDto {
  @ApiProperty({ description: 'Medicine ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  medicineId: string;

  @ApiProperty({ example: 'BATCH-2026-A1', description: 'Manufacturer batch number' })
  @IsString()
  @IsNotEmpty()
  batchNumber: string;

  @ApiProperty({ example: '2027-12-31T23:59:59.000Z', description: 'Batch expiration date (ISO 8601)' })
  @IsISO8601()
  @IsNotEmpty()
  expiryDate: string;

  @ApiProperty({ example: 100, description: 'Quantity received' })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 12.5, description: 'Purchase price per unit' })
  @IsNumber()
  @Min(0)
  purchasePrice: number;

  @ApiProperty({ example: 18.0, description: 'Selling price per unit' })
  @IsNumber()
  @Min(0)
  sellingPrice: number;
}

export class CreatePurchaseDto {
  @ApiProperty({ description: 'Supplier ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  supplierId: string;

  @ApiPropertyOptional({ example: 'Stock order for Q3 inventory replenishment', description: 'Purchase order notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ type: [PurchaseItemInputDto], description: 'Purchased batch items' })
  @IsArray()
  @ArrayMinSize(1, { message: 'Purchase must contain at least one item' })
  @ValidateNested({ each: true })
  @Type(() => PurchaseItemInputDto)
  items: PurchaseItemInputDto[];
}
