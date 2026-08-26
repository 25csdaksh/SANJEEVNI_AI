import { ArrayMinSize, IsArray, IsEnum, IsISO8601, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InvoiceItemType } from '@prisma/client';

export class CreateInvoiceItemDto {
  @ApiProperty({ enum: InvoiceItemType, example: InvoiceItemType.CONSULTATION, description: 'Type of charge item' })
  @IsEnum(InvoiceItemType)
  @IsNotEmpty()
  itemType: InvoiceItemType;

  @ApiPropertyOptional({ example: 'APPOINTMENT', description: 'Reference module type (APPOINTMENT, LABORATORY, PHARMACY)' })
  @IsString()
  @IsOptional()
  referenceType?: string;

  @ApiPropertyOptional({ description: 'Reference record ID (UUID)' })
  @IsString()
  @IsOptional()
  referenceId?: string;

  @ApiProperty({ example: 'General Physician Doctor Consultation', description: 'Item description' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 1, description: 'Quantity' })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 500.0, description: 'Unit price' })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional({ example: 0.0, description: 'Line item discount' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discountAmount?: number = 0;

  @ApiPropertyOptional({ example: 0.0, description: 'Line item tax' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  taxAmount?: number = 0;
}

export class CreateInvoiceDto {
  @ApiProperty({ description: 'Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiPropertyOptional({ example: 50.0, description: 'Invoice-level discount amount' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discountAmount?: number = 0;

  @ApiPropertyOptional({ example: 18.0, description: 'Invoice-level tax amount' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  taxAmount?: number = 0;

  @ApiPropertyOptional({ example: '2026-09-30T23:59:59.000Z', description: 'Payment due date' })
  @IsISO8601()
  @IsOptional()
  dueAt?: string;

  @ApiPropertyOptional({ example: 'Standard OPD consultation and diagnostic charges', description: 'Invoice notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ type: [CreateInvoiceItemDto], description: 'Invoice line items' })
  @IsArray()
  @ArrayMinSize(1, { message: 'Invoice must contain at least one line item' })
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items: CreateInvoiceItemDto[];
}
