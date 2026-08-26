import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'John', description: 'Updated first name' })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe', description: 'Updated last name' })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiPropertyOptional({ example: '+919876543210', description: 'Updated phone number' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ example: '123 Hospital Road, City', description: 'Updated address (Patient only)' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ example: '+919876543999', description: 'Updated emergency contact (Patient only)' })
  @IsString()
  @IsOptional()
  emergencyContact?: string;
}
