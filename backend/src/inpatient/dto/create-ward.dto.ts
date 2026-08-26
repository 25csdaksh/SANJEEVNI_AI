import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WardType } from '@prisma/client';

export class CreateWardDto {
  @ApiProperty({ example: 'WARD-GEN-01', description: 'Unique ward code' })
  @IsString()
  @IsNotEmpty()
  wardCode: string;

  @ApiProperty({ example: 'General Male Medical Ward', description: 'Ward name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Department ID (UUID)' })
  @IsString()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ enum: WardType, example: WardType.GENERAL, description: 'Type of ward' })
  @IsEnum(WardType)
  @IsOptional()
  wardType?: WardType = WardType.GENERAL;

  @ApiPropertyOptional({ example: '2nd Floor, West Wing', description: 'Floor / Location' })
  @IsString()
  @IsOptional()
  floor?: string;

  @ApiPropertyOptional({ example: 20, description: 'Total bed capacity of ward' })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number = 10;
}
