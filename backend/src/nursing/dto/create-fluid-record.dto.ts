import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FluidType } from '@prisma/client';

export class CreateFluidRecordDto {
  @ApiProperty({ description: 'Admission ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  admissionId: string;

  @ApiProperty({ description: 'Patient ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  patientId: string;

  @ApiProperty({ enum: FluidType, example: FluidType.INTAKE, description: 'Type of fluid (INTAKE / OUTPUT)' })
  @IsEnum(FluidType)
  @IsNotEmpty()
  type: FluidType;

  @ApiProperty({ example: 500.0, description: 'Fluid volume in ml' })
  @IsNumber()
  @Min(0.01, { message: 'Volume must be greater than zero' })
  volume: number;

  @ApiPropertyOptional({ example: 'ml', default: 'ml', description: 'Unit' })
  @IsString()
  @IsOptional()
  unit?: string = 'ml';

  @ApiProperty({ example: 'IV Normal Saline', description: 'Source / Route (e.g. Oral, IV Saline, Urine, Drain, Vomit)' })
  @IsString()
  @IsNotEmpty()
  source: string;

  @ApiPropertyOptional({ example: 'Infused over 2 hours without complication', description: 'Notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
