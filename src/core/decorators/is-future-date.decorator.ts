import { ValidateBy } from 'class-validator';

import { Translator } from 'infrastructure/i18n';
import { todayUtcDate } from 'shared/utils/date-only.util';

/** After now. With the text of `@IsDateOnly()` it means after today (UTC). */
export const IsFutureDate = () =>
  ValidateBy(
    { name: 'isFutureDate', validator: { validate: isFuture } },
    { message: Translator.trValMsg('common.validation.date.must_be_future') },
  );

function isFuture(value: unknown): boolean {
  if (value instanceof Date) return value.getTime() > Date.now();
  return typeof value === 'string' && value > todayUtcDate();
}
