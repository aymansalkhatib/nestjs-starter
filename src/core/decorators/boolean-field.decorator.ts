import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsBoolean } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

const LITERALS = new Map<unknown, boolean>([
  ['true', true],
  ['1', true],
  ['false', false],
  ['0', false],
]);

/** Required boolean that also accepts its query-string forms: `true`, `false`, `1` and `0`. */
export function BooleanField(): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => LITERALS.get(value) ?? value),
    Required(),
    IsBoolean({ message: Translator.trValMsg('common.validation.boolean.invalid') }),
  );
}
