import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateDoctorStatusDto {
  @ApiProperty({ example: 'AVAILABLE', description: 'Availability status (AVAILABLE, BUSY, ON_LEAVE)' })
  @IsString()
  @IsNotEmpty()
  availabilityStatus: string;
}
