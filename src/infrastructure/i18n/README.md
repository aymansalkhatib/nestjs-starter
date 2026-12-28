# Translations

[nestjs-i18n](https://nestjs-i18n.com) behind a typed `Translator`. Conventions for keys and texts are in
[`.claude/rules/i18n.md`](../../../.claude/rules/i18n.md).

```ts
throw AppException.notFound('city.errors.not_found');            // errors: the filter translates them
this.translator.tr('otp.messages.code_sent');                    // other texts
@MinLength(3, { message: Translator.trValMsg('common.validation.string.too_short') })
```

The compiler knows every key and its placeholders from `translation-keys.ts`, which `npm run i18n:sync` generates.

The language comes from `X-Lang`, then `Accept-Language`, then English. It is known before the body is
parsed, so even a malformed request gets its error in the right language. Outside a request (seeders, scheduled jobs)
texts are in English.

## Adding a language

Copy `translations/en/` to `translations/<code>/`, translate the files, and run `npm run i18n:sync`.
