import { IsDefined } from 'class-validator';

import { Translator } from 'infrastructure/i18n';

/** The field must be sent and not be null. The other field decorators include it. */
export const Required = () =>
  IsDefined({ message: Translator.trValMsg('common.validation.required') });
