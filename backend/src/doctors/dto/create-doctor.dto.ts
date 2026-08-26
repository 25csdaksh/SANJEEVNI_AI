import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDoctorDto {
  @ApiProperty({ example: 'Dr. Sarah', description: 'Doctor first name' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Smith', description: 'Doctor last name' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'dr.smith@sanjeevni.com', description: 'Doctor email' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'DoctorPass123!', description: 'Initial account password' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ example: '+919876543211', description: 'Contact phone' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'Cardiology', description: 'Medical specialization' })
  @IsString()
  @IsNotEmpty()
  specialization: string;

  @ApiPropertyOptional({ description: 'Associated department ID' })
  @IsString()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ example: 'MED-LIC-98765', description: 'Medical license number' })
  @IsString()
  @IsOptional()
  licenseNumber?: string;
}
