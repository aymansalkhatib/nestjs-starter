import { IsOptional } from 'class-validator';

import { PositiveIntegerId } from 'core/decorators/positive-integer-id.decorator';
import { TrimmedString } from 'core/decorators/trimmed-string.decorator';
import { PaginationQueryDto } from 'core/pagination/pagination-query.dto';

export class ListAreasQueryDto extends PaginationQueryDto {
  @IsOptional()
  @TrimmedString({ max: 128 })
  search?: string;

  @IsOptional()
  @PositiveIntegerId()
  cityId?: number;
}
