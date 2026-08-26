import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TransferAdmissionDto {
  @ApiProperty({ description: 'Target Available Bed ID (UUID)' })
  @IsString()
  @IsNotEmpty()
  targetBedId: string;

  @ApiProperty({ example: 'Patient upgraded to ICU for close monitoring', description: 'Transfer reason' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ example: 'Transferred per Dr. Miller instructions', description: 'Transfer notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
