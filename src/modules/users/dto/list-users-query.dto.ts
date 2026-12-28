import { IsOptional } from 'class-validator';

import { BooleanField } from 'core/decorators/boolean-field.decorator';
import { TrimmedString } from 'core/decorators/trimmed-string.decorator';
import { PaginationQueryDto } from 'core/pagination/pagination-query.dto';

export class ListUsersQueryDto extends PaginationQueryDto {
  /** Part of the first name, last name, full name or phone. */
  @IsOptional()
  @TrimmedString({ max: 200 })
  search?: string;

  @IsOptional()
  @BooleanField()
  isActive?: boolean;

  @IsOptional()
  @BooleanField()
  isProfileCompleted?: boolean;
}
