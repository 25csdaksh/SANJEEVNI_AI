import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ReviewDischargeRequestDto {
  @ApiPropertyOptional({ example: 'Discharge approved by attending consultant physician', description: 'Review notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
