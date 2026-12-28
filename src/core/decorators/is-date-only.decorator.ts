import { applyDecorators } from '@nestjs/common';
import { ValidateBy } from 'class-validator';

import { Translator } from 'infrastructure/i18n';
import { isDateOnly } from 'shared/utils/date-only.util';

import { Required } from './required.decorator';

/**
 * Calendar date as `YYYY-MM-DD`, for days that have no time or time zone, such as a
 * birthday. As a full timestamp, a client east of UTC would send the day before.
 */
export function IsDateOnly(): PropertyDecorator {
  return applyDecorators(
    Required(),
    ValidateBy(
      { name: 'isDateOnly', validator: { validate: isDateOnly } },
      { message: Translator.trValMsg('common.validation.date.must_be_date_only') },
    ),
  );
}
