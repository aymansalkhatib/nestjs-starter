import { IsOptional } from 'class-validator';

import { EnumField } from 'core/decorators/enum-field.decorator';
import { IsDateOnly } from 'core/decorators/is-date-only.decorator';
import { IsName } from 'core/decorators/is-name.decorator';
import { IsPastDate } from 'core/decorators/is-past-date.decorator';
import { PositiveIntegerId } from 'core/decorators/positive-integer-id.decorator';
import { TrimmedString } from 'core/decorators/trimmed-string.decorator';

import { Gender } from '../enums/gender.enum';

export class CompleteUserProfileDto {
  @TrimmedString({ max: 100 })
  @IsName()
  firstName: string;

  @TrimmedString({ max: 100 })
  @IsName()
  lastName: string;

  @EnumField(Gender)
  gender: Gender;

  @IsDateOnly()
  @IsPastDate()
  birthDate: string;

  @PositiveIntegerId()
  cityId: number;

  @IsOptional()
  @TrimmedString({ max: 512 })
  address?: string | null;
}
