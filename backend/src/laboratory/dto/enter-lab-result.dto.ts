import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EnterLabResultDto {
  @ApiProperty({ example: '14.2', description: 'Observed lab result value (numeric or text format)' })
  @IsString()
  @IsNotEmpty()
  resultValue: string;

  @ApiPropertyOptional({ example: 'g/dL', description: 'Measurement unit' })
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiPropertyOptional({ example: '12.0 - 15.5', description: 'Normal reference range' })
  @IsString()
  @IsOptional()
  referenceRange?: string;

  @ApiPropertyOptional({ example: 'NORMAL', description: 'Result interpretation (NORMAL, HIGH, LOW, CRITICAL)' })
  @IsString()
  @IsOptional()
  interpretation?: string;

  @ApiPropertyOptional({ example: 'No abnormal morphology detected', description: 'Lab technician remarks' })
  @IsString()
  @IsOptional()
  remarks?: string;
}
