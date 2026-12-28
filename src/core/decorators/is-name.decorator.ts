import { Matches } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

// Letters of any alphabet with their accents, in words joined by one separator.
const NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;

/** Name of a person. Examples: `محمد علي`, `Jean-Luc`, `O'Connor`. */
export const IsName = () =>
  Matches(NAME_PATTERN, { message: Translator.trValMsg('common.validation.name.invalid') });
