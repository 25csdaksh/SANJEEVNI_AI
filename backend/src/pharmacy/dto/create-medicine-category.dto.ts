import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMedicineCategoryDto {
  @ApiProperty({ example: 'Antibiotics', description: 'Unique category name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Antimicrobial medication category', description: 'Category description' })
  @IsString()
  @IsOptional()
  description?: string;
}
