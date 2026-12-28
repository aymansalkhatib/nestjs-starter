import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

import { Translator } from 'infrastructure/i18n';
import { parseIntegerText } from 'shared/utils/number.util';

import { Required } from './required.decorator';

/** Required whole number within bounds, in a body or a query string. */
export function IntegerField({ min, max }: { min: number; max: number }): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => parseIntegerText(value)),
    Required(),
    IsInt({ message: Translator.trValMsg('common.validation.number.invalid') }),
    Min(min, { message: Translator.trValMsg('common.validation.number.too_small') }),
    Max(max, { message: Translator.trValMsg('common.validation.number.too_large') }),
  );
}
