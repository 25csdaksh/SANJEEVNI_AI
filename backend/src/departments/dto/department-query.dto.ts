import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class DepartmentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by department status (ACTIVE/INACTIVE)' })
  @IsString()
  @IsOptional()
  status?: string;
}
