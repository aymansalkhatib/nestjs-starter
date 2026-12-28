import { Injectable } from '@nestjs/common';
import { ValidationArguments } from 'class-validator';
import { I18nContext, I18nService, i18nValidationMessage } from 'nestjs-i18n';

import { TranslationInterpolations, TranslationKey } from './translation-keys';

type InterpolationArgs<K extends TranslationKey> = TranslationInterpolations[K] extends undefined
  ? []
  : [interpolations: TranslationInterpolations[K]];

/**
 * Translates into the language of the current request, read from I18nContext
 * (AsyncLocalStorage), so singleton services can inject it.
 */
@Injectable()
export class Translator {
  constructor(private readonly i18n: I18nService) {}

  /** Outside a request (seeders, cron jobs) the default language is used. */
  tr<K extends TranslationKey>(key: K, ...[args]: InterpolationArgs<K>): string {
    return this.i18n.translate(key, { lang: I18nContext.current()?.lang, args });
  }

  /** For a key chosen at run time, where the placeholders cannot be type-checked. */
  trDynamic(key: TranslationKey, args?: Record<string, string | number>): string {
    return this.i18n.translate(key, { lang: I18nContext.current()?.lang, args });
  }

  /** For code that cannot inject the service. Outside a request it returns the key. */
  static trStatic<K extends TranslationKey>(key: K, ...[args]: InterpolationArgs<K>): string {
    return I18nContext.current()?.translate(key, { args }) ?? key;
  }

  /**
   * Message for a class-validator decorator. `{property}` becomes the label of the
   * field in `field.json`, and `{min}` / `{max}` the bound given to the decorator.
   */
  static trValMsg(
    key: TranslationKey,
    interpolations?: Record<string, unknown>,
  ): (args: ValidationArguments) => string {
    return (args) => {
      const [bound] = (args.constraints ?? []) as unknown[];
      return i18nValidationMessage(key, {
        property: Translator.fieldLabel(args.property),
        min: bound,
        max: bound,
        ...interpolations,
      })(args);
    };
  }

  /** The label of a DTO field, or its name when `field.json` has none. */
  static fieldLabel(property: string): string {
    const key = `field.${property}`;
    const label = I18nContext.current()?.translate<string, string>(key);
    return !label || label === key ? property : label;
  }
}
