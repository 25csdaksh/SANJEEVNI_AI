import { IsNumber, IsOptional, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class VitalSignsDto {
  @ApiPropertyOptional({ example: 98.6, description: 'Body temperature in Fahrenheit (°F)' })
  @IsNumber()
  @IsOptional()
  temperature?: number;

  @ApiPropertyOptional({ example: 72, description: 'Heart rate in beats per minute (BPM)' })
  @IsNumber()
  @IsOptional()
  heartRate?: number;

  @ApiPropertyOptional({ example: 16, description: 'Respiratory rate per minute' })
  @IsNumber()
  @IsOptional()
  respiratoryRate?: number;

  @ApiPropertyOptional({ example: 120, description: 'Blood pressure systolic (mmHg)' })
  @IsNumber()
  @IsOptional()
  bloodPressureSystolic?: number;

  @ApiPropertyOptional({ example: 80, description: 'Blood pressure diastolic (mmHg)' })
  @IsNumber()
  @IsOptional()
  bloodPressureDiastolic?: number;

  @ApiPropertyOptional({ example: 98.5, description: 'Oxygen saturation percentage (SPO2 %)' })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  oxygenSaturation?: number;

  @ApiPropertyOptional({ example: 70.5, description: 'Weight in kilograms (kg)' })
  @IsNumber()
  @IsOptional()
  weight?: number;

  @ApiPropertyOptional({ example: 175.0, description: 'Height in centimeters (cm)' })
  @IsNumber()
  @IsOptional()
  height?: number;
}
