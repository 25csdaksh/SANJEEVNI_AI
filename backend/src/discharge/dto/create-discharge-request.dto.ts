import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDischargeRequestDto {
  @ApiProperty({ description: 'Active Admission ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  admissionId: string;

  @ApiProperty({ example: 'Treatment completed successfully, patient condition stable for discharge', description: 'Reason for discharge request' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ example: 'Planned discharge after morning vitals check', description: 'Notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
