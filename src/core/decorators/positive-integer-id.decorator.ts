import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

import { Translator } from 'infrastructure/i18n';
import { parseIntegerText } from 'shared/utils/number.util';

import { Required } from './required.decorator';

/** Largest value of a Postgres `integer` column. */
export const MAX_ID = 2_147_483_647;

/** Id of a related record, in a body or a query string. Add `@IsOptional()` when it may be null. */
export function PositiveIntegerId(): PropertyDecorator {
  const message = Translator.trValMsg('common.validation.id.invalid');
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => parseIntegerText(value)),
    Required(),
    IsInt({ message }),
    Min(1, { message }),
    Max(MAX_ID, { message }),
  );
}
