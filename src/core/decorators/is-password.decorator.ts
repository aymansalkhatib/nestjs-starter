import { applyDecorators } from '@nestjs/common';
import { IsByteLength, IsString, MinLength } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

const MIN_LENGTH = 8;

/** bcrypt ignores everything after this byte, so a longer password would be cut silently. */
const MAX_BYTES = 72;

/** A password being set. It is never trimmed: spaces are part of it. */
export function IsPassword(): PropertyDecorator {
  return applyDecorators(
    Required(),
    IsString({ message: Translator.trValMsg('common.validation.string.invalid') }),
    MinLength(MIN_LENGTH, { message: Translator.trValMsg('common.validation.string.too_short') }),
    IsByteLength(0, MAX_BYTES, {
      message: Translator.trValMsg('common.validation.password.too_long'),
    }),
  );
}
