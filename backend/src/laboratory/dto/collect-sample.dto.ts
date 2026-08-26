import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SampleType } from '@prisma/client';

export class CollectSampleDto {
  @ApiPropertyOptional({ enum: SampleType, description: 'Sample type collected' })
  @IsEnum(SampleType)
  @IsOptional()
  sampleType?: SampleType;

  @ApiPropertyOptional({ example: 'Sample collected from arm vein at 09:30 AM', description: 'Sample collection notes' })
  @IsString()
  @IsOptional()
  collectionNotes?: string;
}
