import { applyDecorators } from '@nestjs/common';
import { Matches } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

const HHMM_OR_END_OF_DAY_PATTERN = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;

/** End of a time range: like `@IsTimeHHMM()`, plus `24:00` for the end of the day. */
export const IsTimeHHMMOrEndOfDay = () =>
  applyDecorators(
    Required(),
    Matches(HHMM_OR_END_OF_DAY_PATTERN, {
      message: Translator.trValMsg('common.validation.time.invalid_format'),
    }),
  );
