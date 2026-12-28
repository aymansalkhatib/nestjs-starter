import { applyDecorators } from '@nestjs/common';
import { IsEnum } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

/** Required value of an enum. */
export function EnumField(values: Record<string, string>): PropertyDecorator {
  return applyDecorators(
    Required(),
    IsEnum(values, { message: Translator.trValMsg('common.validation.enum.invalid') }),
  );
}
