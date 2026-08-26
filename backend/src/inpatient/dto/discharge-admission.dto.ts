import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DischargeAdmissionDto {
  @ApiProperty({ example: 'Treatment completed successfully, patient recovered', description: 'Discharge reason' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ example: 'Follow-up appointment scheduled in 7 days', description: 'Discharge notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
