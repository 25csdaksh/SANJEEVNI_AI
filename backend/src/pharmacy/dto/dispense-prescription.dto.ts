import { ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DispenseItemInputDto {
  @ApiProperty({ description: 'Prescription Item ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  prescriptionItemId: string;

  @ApiProperty({ example: 10, description: 'Quantity to dispense' })
  @IsInt()
  @Min(1)
  quantity: number;
}

export class DispensePrescriptionDto {
  @ApiProperty({ description: 'Active Prescription ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  prescriptionId: string;

  @ApiProperty({ type: [DispenseItemInputDto], description: 'List of prescription items to dispense' })
  @IsArray()
  @ArrayMinSize(1, { message: 'Dispensing request must contain at least one item' })
  @ValidateNested({ each: true })
  @Type(() => DispenseItemInputDto)
  items: DispenseItemInputDto[];
}
