import { ValidateBy } from 'class-validator';

import { Translator } from 'infrastructure/i18n';
import { todayUtcDate } from 'shared/utils/date-only.util';

/** Before now. With the text of `@IsDateOnly()` it means before today (UTC). */
export const IsPastDate = () =>
  ValidateBy(
    { name: 'isPastDate', validator: { validate: isPast } },
    { message: Translator.trValMsg('common.validation.date.must_be_past') },
  );

function isPast(value: unknown): boolean {
  if (value instanceof Date) return value.getTime() < Date.now();
  return typeof value === 'string' && value < todayUtcDate();
}
