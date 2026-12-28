---
name: add-i18n-keys
description: Adds or changes Arabic and English texts of this NestJS starter (error messages, result messages, field labels) and regenerates the typed keys. Use when a translation is missing, when a Translator or AppException key does not compile, or when a message should read differently.
argument-hint: "<what the texts are for>"
---

# Texts: $ARGUMENTS

1. Pick the namespace. The entity's own file for its errors, `field.json` for the label of a DTO
   field, `common.json` only for what every module shares. Look first: a fitting key may exist.
2. Name the key by the convention in `.claude/rules/i18n.md`. Under `errors` the name becomes an API
   code (`order.errors.already_paid` → `ORDER_ALREADY_PAID`), so choose it as carefully as a route.
3. Write both languages in `src/infrastructure/i18n/translations/{ar,en}/<namespace>.json`, with the
   same `{placeholders}`. Arabic is clear Modern Standard Arabic, not a word-for-word translation.
4. `npm run i18n:sync`. It stops and lists what is missing or different between the languages.
5. Use it:

   ```ts
   throw AppException.conflict('order.errors.already_paid');
   this.translator.tr('order.messages.shipped', { days });
   ```

6. `npm run check`.

Renaming or deleting a key under `errors` changes the API: say so, and update the Postman collection.
