import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLabCategoryDto {
  @ApiProperty({ example: 'Hematology', description: 'Unique category name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Blood count and coagulation studies', description: 'Category description' })
  @IsString()
  @IsOptional()
  description?: string;
}
