import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RoomType } from '@prisma/client';

export class CreateRoomDto {
  @ApiProperty({ example: 'R-201', description: 'Room number (unique per ward)' })
  @IsString()
  @IsNotEmpty()
  roomNumber: string;

  @ApiProperty({ description: 'Ward ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  wardId: string;

  @ApiPropertyOptional({ enum: RoomType, example: RoomType.GENERAL, description: 'Type of room' })
  @IsEnum(RoomType)
  @IsOptional()
  roomType?: RoomType = RoomType.GENERAL;

  @ApiPropertyOptional({ example: '2nd Floor', description: 'Floor location' })
  @IsString()
  @IsOptional()
  floor?: string;

  @ApiPropertyOptional({ example: 4, description: 'Bed capacity of room' })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number = 1;
}
