import { applyDecorators } from '@nestjs/common';
import { ValidateBy } from 'class-validator';

import { Translator } from 'infrastructure/i18n';
import { isValidIanaTimezone } from 'shared/utils/timezone.util';

import { Required } from './required.decorator';

/** IANA time zone, for example `Asia/Damascus`. */
export const IsIanaTimezone = () =>
  applyDecorators(
    Required(),
    ValidateBy(
      {
        name: 'isIanaTimezone',
        validator: {
          validate: (value: unknown) => typeof value === 'string' && isValidIanaTimezone(value),
        },
      },
      { message: Translator.trValMsg('common.validation.timezone.invalid') },
    ),
  );
