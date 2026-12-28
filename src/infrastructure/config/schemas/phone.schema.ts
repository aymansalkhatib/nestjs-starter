import { getCountries } from 'libphonenumber-js';
import { z } from 'zod';

export const phoneSchema = z.object({
  // Country assumed for numbers written without a country code, for example `SY`
  // turns 0936000001 into +963936000001. ISO 3166-1 alpha-2.
  PHONE_DEFAULT_REGION: z.enum(getCountries()),
});
