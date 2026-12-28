import { applyDecorators } from '@nestjs/common';
import { Matches } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

const HHMM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Time of day from `00:00` to `23:59`. For the end of a range see `@IsTimeHHMMOrEndOfDay()`. */
export const IsTimeHHMM = () =>
  applyDecorators(
    Required(),
    Matches(HHMM_PATTERN, {
      message: Translator.trValMsg('common.validation.time.invalid_format'),
    }),
  );
