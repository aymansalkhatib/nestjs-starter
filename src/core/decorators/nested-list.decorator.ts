import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsObject, ValidateNested } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

interface NestedListOptions {
  /** Defaults to 1. */
  min?: number;
  /** Always bounded: each item costs a validation and usually a row. */
  max: number;
}

/** Required list whose items have their own DTO: `@NestedList(() => OrderItemDto, { max: 50 })`. */
export function NestedList(
  dto: () => new () => object,
  { min = 1, max }: NestedListOptions,
): PropertyDecorator {
  const message = Translator.trValMsg('common.validation.object.invalid');
  return applyDecorators(
    Type(dto),
    Required(),
    IsArray({ message: Translator.trValMsg('common.validation.array.invalid') }),
    ArrayMinSize(min, { message: Translator.trValMsg('common.validation.array.too_small') }),
    ArrayMaxSize(max, { message: Translator.trValMsg('common.validation.array.too_large') }),
    // ValidateNested alone accepts null and a list as an item.
    IsObject({ each: true, message }),
    ValidateNested({ each: true, message }),
  );
}
