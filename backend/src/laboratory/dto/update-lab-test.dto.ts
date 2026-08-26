import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SampleType } from '@prisma/client';

export class UpdateLabTestDto {
  @ApiPropertyOptional({ example: 'Updated Test Name', description: 'Test name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 'Updated description', description: 'Test description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Category ID' })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ enum: SampleType, description: 'Sample type' })
  @IsEnum(SampleType)
  @IsOptional()
  sampleType?: SampleType;

  @ApiPropertyOptional({ example: '12 hours', description: 'Turnaround time' })
  @IsString()
  @IsOptional()
  turnaroundTime?: string;

  @ApiPropertyOptional({ example: 500.0, description: 'Test price' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @ApiPropertyOptional({ example: true, description: 'Active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
