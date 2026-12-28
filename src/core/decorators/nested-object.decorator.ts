import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsObject, ValidateNested } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

/** Required object described by its own DTO: `@NestedObject(() => AddressDto)`. */
export function NestedObject(dto: () => new () => object): PropertyDecorator {
  const message = Translator.trValMsg('common.validation.object.invalid');
  return applyDecorators(Type(dto), Required(), IsObject({ message }), ValidateNested({ message }));
}
