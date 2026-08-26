import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class DoctorQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by Department ID' })
  @IsString()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ description: 'Filter by availability status (AVAILABLE, ON_LEAVE, BUSY)' })
  @IsString()
  @IsOptional()
  availabilityStatus?: string;
}
