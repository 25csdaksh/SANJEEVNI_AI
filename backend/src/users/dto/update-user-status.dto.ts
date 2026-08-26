import { IsBoolean, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserStatusDto {
  @ApiProperty({ example: false, description: 'Active status flag' })
  @IsBoolean()
  @IsNotEmpty()
  isActive: boolean;
}
