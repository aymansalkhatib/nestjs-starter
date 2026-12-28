import { z } from 'zod';

/**
 * Boolean read from an env string: true/false, yes/no, on/off, 1/0. Use it
 * instead of `z.coerce.boolean()`, which turns the string "false" into `true`.
 */
export const envBoolean = () =>
  z.stringbool({
    truthy: ['true', 'yes', 'on', '1'],
    falsy: ['false', 'no', 'off', '0'],
  });
