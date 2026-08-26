import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SampleType } from '@prisma/client';

export class CreateLabTestDto {
  @ApiProperty({ example: 'CBC-001', description: 'Unique test code' })
  @IsString()
  @IsNotEmpty()
  testCode: string;

  @ApiProperty({ example: 'Complete Blood Count (CBC)', description: 'Test name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Measures RBC, WBC, Hemoglobin, and Platelets', description: 'Test description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Associated Category ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  categoryId: string;

  @ApiPropertyOptional({ enum: SampleType, default: SampleType.BLOOD, description: 'Sample type required' })
  @IsEnum(SampleType)
  @IsOptional()
  sampleType?: SampleType = SampleType.BLOOD;

  @ApiPropertyOptional({ example: '24 hours', description: 'Expected turnaround time' })
  @IsString()
  @IsOptional()
  turnaroundTime?: string;

  @ApiPropertyOptional({ example: 450.0, default: 0.0, description: 'Test price' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number = 0.0;
}
