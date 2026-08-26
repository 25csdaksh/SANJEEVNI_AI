import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateDoctorDto {
  @ApiPropertyOptional({ example: 'Interventional Cardiology', description: 'Updated specialization' })
  @IsString()
  @IsOptional()
  specialization?: string;

  @ApiPropertyOptional({ description: 'Updated department ID' })
  @IsString()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ example: 'MED-LIC-98765', description: 'Medical license number' })
  @IsString()
  @IsOptional()
  licenseNumber?: string;

  @ApiPropertyOptional({ example: 'AVAILABLE', description: 'Availability status (AVAILABLE, BUSY, ON_LEAVE)' })
  @IsString()
  @IsOptional()
  availabilityStatus?: string;
}
