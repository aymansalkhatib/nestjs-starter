import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

interface TrimmedStringOptions {
  /** Shortest accepted text, counted after trimming. Defaults to 1. */
  min?: number;
  max: number;
}

/**
 * Required text, without the spaces around it. Blank text counts as missing, so with
 * `@IsOptional()` it clears the field like null does.
 */
export function TrimmedString({ min = 1, max }: TrimmedStringOptions): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() || null : value,
    ),
    Required(),
    IsString({ message: Translator.trValMsg('common.validation.string.invalid') }),
    MinLength(min, { message: Translator.trValMsg('common.validation.string.too_short') }),
    MaxLength(max, { message: Translator.trValMsg('common.validation.string.too_long') }),
  );
}
