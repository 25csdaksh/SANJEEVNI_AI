import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class PatientQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by gender (MALE, FEMALE, OTHER)' })
  @IsString()
  @IsOptional()
  gender?: string;

  @ApiPropertyOptional({ description: 'Filter by blood group (e.g. A+, O+, B-)' })
  @IsString()
  @IsOptional()
  bloodGroup?: string;
}
