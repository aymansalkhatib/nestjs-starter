import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

import { MAX_ID } from 'core/decorators/positive-integer-id.decorator';
import { AppException } from 'core/exceptions/app.exception';
import { Translator } from 'infrastructure/i18n';
import { parseIntegerText } from 'shared/utils/number.util';

/** Id in a route: `@Param('id', PositiveIntPipe) id: number`. */
@Injectable()
export class PositiveIntPipe implements PipeTransform<unknown, number> {
  constructor(private readonly translator: Translator) {}

  transform(value: unknown, { data: field = 'id' }: ArgumentMetadata): number {
    const id = parseIntegerText(value);
    if (typeof id === 'number' && id > 0 && id <= MAX_ID) return id;

    const property = Translator.fieldLabel(field);
    const message = this.translator.tr('common.validation.id.invalid', { property });
    throw AppException.validationFailed([{ field, message }]);
  }
}
