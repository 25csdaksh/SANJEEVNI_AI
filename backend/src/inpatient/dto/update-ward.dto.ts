import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { WardType } from '@prisma/client';

export class UpdateWardDto {
  @ApiPropertyOptional({ example: 'Updated Ward Name', description: 'Ward name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Department ID' })
  @IsString()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ enum: WardType, description: 'Ward type' })
  @IsEnum(WardType)
  @IsOptional()
  wardType?: WardType;

  @ApiPropertyOptional({ example: '3rd Floor', description: 'Floor location' })
  @IsString()
  @IsOptional()
  floor?: string;

  @ApiPropertyOptional({ example: 25, description: 'Capacity' })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @ApiPropertyOptional({ example: true, description: 'Active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
