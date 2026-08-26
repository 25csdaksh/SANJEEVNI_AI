import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMedicineDto {
  @ApiProperty({ example: 'MED-001', description: 'Unique medicine code' })
  @IsString()
  @IsNotEmpty()
  medicineCode: string;

  @ApiProperty({ example: 'Paracetamol', description: 'Brand/Commercial medicine name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Acetaminophen', description: 'Generic chemical name' })
  @IsString()
  @IsOptional()
  genericName?: string;

  @ApiProperty({ description: 'Category ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  categoryId: string;

  @ApiPropertyOptional({ example: 'Pfizer / Sun Pharma', description: 'Pharmaceutical manufacturer' })
  @IsString()
  @IsOptional()
  manufacturer?: string;

  @ApiPropertyOptional({ example: 'Tablet', description: 'Form (Tablet, Syrup, Capsule, Injection)' })
  @IsString()
  @IsOptional()
  dosageForm?: string;

  @ApiPropertyOptional({ example: '500 mg', description: 'Strength' })
  @IsString()
  @IsOptional()
  strength?: string;

  @ApiPropertyOptional({ example: 'Box of 10 Strips', description: 'Packaging unit' })
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiPropertyOptional({ example: 20, default: 10, description: 'Reorder threshold level for low stock detection' })
  @IsInt()
  @Min(0)
  @IsOptional()
  reorderLevel?: number = 10;
}
