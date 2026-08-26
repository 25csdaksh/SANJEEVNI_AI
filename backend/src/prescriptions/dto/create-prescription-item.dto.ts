import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePrescriptionItemDto {
  @ApiProperty({ example: 'Paracetamol', description: 'Commercial or brand medicine name' })
  @IsString()
  @IsNotEmpty()
  medicineName: string;

  @ApiPropertyOptional({ example: 'Acetaminophen', description: 'Generic chemical name' })
  @IsString()
  @IsOptional()
  genericName?: string;

  @ApiProperty({ example: '500 mg', description: 'Medication dosage strength' })
  @IsString()
  @IsNotEmpty()
  dosage: string;

  @ApiProperty({ example: 'Twice daily', description: 'Administration frequency' })
  @IsString()
  @IsNotEmpty()
  frequency: string;

  @ApiProperty({ example: '5 days', description: 'Duration of course' })
  @IsString()
  @IsNotEmpty()
  duration: string;

  @ApiPropertyOptional({ example: 'Oral', description: 'Route of administration (Oral, Topical, IV)' })
  @IsString()
  @IsOptional()
  route?: string;

  @ApiPropertyOptional({ example: 10, default: 1, description: 'Total units/tablets quantity' })
  @IsInt()
  @Min(1)
  @IsOptional()
  quantity?: number = 1;

  @ApiPropertyOptional({ example: 'Take after food with water', description: 'Special patient instructions' })
  @IsString()
  @IsOptional()
  instructions?: string;
}
