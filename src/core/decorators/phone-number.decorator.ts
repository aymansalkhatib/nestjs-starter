import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { ValidateBy } from 'class-validator';
import { type CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js/mobile';

import { Translator } from 'infrastructure/i18n';

import { Required } from './required.decorator';

/**
 * Mobile number of any country, saved in the international form `+963936000001`.
 * A number written without a country code belongs to PHONE_DEFAULT_REGION.
 */
export function PhoneNumber(): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => toInternational(value)),
    Required(),
    ValidateBy(
      { name: 'isInternationalMobile', validator: { validate: isInternationalMobile } },
      { message: Translator.trValMsg('common.validation.phone.invalid') },
    ),
  );
}

function toInternational(value: unknown): unknown {
  // Read from the environment because decorators have no access to DI.
  const region = process.env.PHONE_DEFAULT_REGION as CountryCode | undefined;
  const parsed = typeof value === 'string' ? parsePhoneNumberFromString(value, region) : undefined;
  return parsed?.isValid() ? parsed.number : value;
}

function isInternationalMobile(value: unknown): boolean {
  return typeof value === 'string' && parsePhoneNumberFromString(value)?.isValid() === true;
}
