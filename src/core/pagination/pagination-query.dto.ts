import { IsOptional } from 'class-validator';

import { IntegerField } from 'core/decorators/integer-field.decorator';

const MAX_PAGE_SIZE = 50;

// Postgres reads and throws away every row before the page. Filters serve better than page 5000.
const MAX_PAGE = 100_000;

/** Query string of a paginated list. Extend it to add filters. */
export class PaginationQueryDto {
  @IsOptional()
  @IntegerField({ min: 1, max: MAX_PAGE })
  page = 1;

  @IsOptional()
  @IntegerField({ min: 1, max: MAX_PAGE_SIZE })
  limit = 10;
}
