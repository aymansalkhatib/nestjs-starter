import { ValidateIf } from 'class-validator';

/**
 * Makes a PATCH field optional without accepting null: `undefined` skips the other
 * validators, `null` still fails them. Use `@IsOptional()` when null clears the value.
 */
export const SkipIfUndefined = () => ValidateIf((_, value) => value !== undefined);
