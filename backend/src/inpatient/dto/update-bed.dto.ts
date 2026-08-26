import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { BedStatus } from '@prisma/client';

export class UpdateBedDto {
  @ApiPropertyOptional({ example: 'B-01-A', description: 'Bed number' })
  @IsString()
  @IsOptional()
  bedNumber?: string;

  @ApiPropertyOptional({ enum: BedStatus, description: 'Bed status' })
  @IsEnum(BedStatus)
  @IsOptional()
  status?: BedStatus;

  @ApiPropertyOptional({ example: true, description: 'Active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
