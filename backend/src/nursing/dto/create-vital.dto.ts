import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateVitalDto {
  @ApiProperty({ description: 'Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiPropertyOptional({ description: 'Active Admission ID (UUID)' })
  @IsString()
  @IsOptional()
  admissionId?: string;

  @ApiPropertyOptional({ example: 37.2, description: 'Body temperature in Celsius (30.0 - 45.0)' })
  @IsNumber()
  @Min(30, { message: 'Temperature must be at least 30°C' })
  @Max(45, { message: 'Temperature cannot exceed 45°C' })
  @IsOptional()
  temperature?: number;

  @ApiPropertyOptional({ example: 78, description: 'Heart rate in bpm (1 - 300)' })
  @IsInt()
  @Min(1)
  @Max(300)
  @IsOptional()
  heartRate?: number;

  @ApiPropertyOptional({ example: 16, description: 'Respiratory rate in breaths per minute (1 - 100)' })
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  respiratoryRate?: number;

  @ApiPropertyOptional({ example: 120, description: 'Systolic blood pressure in mmHg (1 - 300)' })
  @IsInt()
  @Min(1)
  @Max(300)
  @IsOptional()
  bloodPressureSystolic?: number;

  @ApiPropertyOptional({ example: 80, description: 'Diastolic blood pressure in mmHg (1 - 200)' })
  @IsInt()
  @Min(1)
  @Max(200)
  @IsOptional()
  bloodPressureDiastolic?: number;

  @ApiPropertyOptional({ example: 98.5, description: 'Oxygen saturation percentage SpO2 (0 - 100)' })
  @IsNumber()
  @Min(0, { message: 'Oxygen saturation cannot be negative' })
  @Max(100, { message: 'Oxygen saturation cannot exceed 100%' })
  @IsOptional()
  oxygenSaturation?: number;

  @ApiPropertyOptional({ example: 70.5, description: 'Weight in kg' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  weight?: number;

  @ApiPropertyOptional({ example: 175.0, description: 'Height in cm' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  height?: number;

  @ApiPropertyOptional({ example: 2, description: 'Pain scale score (0 - 10)' })
  @IsInt()
  @Min(0)
  @Max(10, { message: 'Pain score must be between 0 and 10' })
  @IsOptional()
  painScore?: number;

  @ApiPropertyOptional({ example: 'Patient in stable condition post medication', description: 'Clinical observations' })
  @IsString()
  @IsOptional()
  notes?: string;
}
