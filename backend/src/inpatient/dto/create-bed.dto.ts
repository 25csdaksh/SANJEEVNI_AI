import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BedStatus } from '@prisma/client';

export class CreateBedDto {
  @ApiProperty({ example: 'B-01', description: 'Bed number (unique per room)' })
  @IsString()
  @IsNotEmpty()
  bedNumber: string;

  @ApiProperty({ description: 'Room ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  roomId: string;

  @ApiPropertyOptional({ enum: BedStatus, example: BedStatus.AVAILABLE, description: 'Initial bed status' })
  @IsEnum(BedStatus)
  @IsOptional()
  status?: BedStatus = BedStatus.AVAILABLE;
}
