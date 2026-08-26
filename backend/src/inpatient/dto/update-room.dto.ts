import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { RoomType } from '@prisma/client';

export class UpdateRoomDto {
  @ApiPropertyOptional({ example: 'R-201-A', description: 'Room number' })
  @IsString()
  @IsOptional()
  roomNumber?: string;

  @ApiPropertyOptional({ enum: RoomType, description: 'Room type' })
  @IsEnum(RoomType)
  @IsOptional()
  roomType?: RoomType;

  @ApiPropertyOptional({ example: '2nd Floor', description: 'Floor location' })
  @IsString()
  @IsOptional()
  floor?: string;

  @ApiPropertyOptional({ example: 6, description: 'Room capacity' })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @ApiPropertyOptional({ example: true, description: 'Active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
