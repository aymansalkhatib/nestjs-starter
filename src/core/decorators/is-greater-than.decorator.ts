import { ValidateBy, ValidationArguments } from 'class-validator';

import { TranslationKey, Translator } from 'infrastructure/i18n';

type Comparable = number | string | Date;

/**
 * The value must be greater than another field of the same DTO. Works for numbers,
 * dates, and text that sorts naturally, such as `HH:mm`. Passes while either side
 * is missing: whether a field is required is for its own validators.
 */
export const IsGreaterThan = (property: string) =>
  compareWith(property, 'common.validation.greater_than.invalid', (value, other) => value > other);

/** Like `@IsGreaterThan()`, but accepts equal values. */
export const IsGreaterThanOrEqual = (property: string) =>
  compareWith(
    property,
    'common.validation.greater_than_or_equal.invalid',
    (value, other) => value >= other,
  );

function compareWith(
  property: string,
  messageKey: TranslationKey,
  isValid: (value: Comparable, other: Comparable) => boolean,
): PropertyDecorator {
  return ValidateBy(
    {
      name: 'compareWith',
      validator: {
        validate(value: Comparable | null | undefined, args?: ValidationArguments): boolean {
          const other = (args!.object as Record<string, Comparable | null | undefined>)[property];
          return value == null || other == null || isValid(value, other);
        },
      },
    },
    {
      message: (args) =>
        Translator.trValMsg(messageKey, { related: Translator.fieldLabel(property) })(args),
    },
  );
}
