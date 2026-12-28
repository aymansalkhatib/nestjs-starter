import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsDate } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

const UTC_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

/**
 * Exact moment in UTC, for example `2026-04-28T10:30:00.000Z`, converted to a Date.
 * A value without the final `Z` is rejected instead of being read in some time zone.
 */
export function IsUtcIso8601(): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' && UTC_ISO_PATTERN.test(value) ? new Date(value) : value,
    ),
    Required(),
    IsDate({ message: Translator.trValMsg('common.validation.date.must_be_utc_iso8601') }),
  );
}
