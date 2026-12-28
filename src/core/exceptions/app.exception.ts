import { HttpException, HttpStatus } from '@nestjs/common';

import type { TranslationInterpolations, TranslationKey } from 'infrastructure/i18n';

/** Translation keys that describe a failure, for example `city.errors.not_found`. */
export type ErrorKey = Extract<TranslationKey, `${string}.errors.${string}`>;

type ErrorArgs<K extends ErrorKey> = TranslationInterpolations[K] extends undefined
  ? []
  : [args: TranslationInterpolations[K]];

export interface FieldError {
  /** Where the value is in the request, for example `address.city`. */
  field: string;
  message: string;
}

/**
 * The only exception this project throws for a failure the client should see.
 *
 * One translation key gives both parts of the response: the message, in the language
 * of the caller, and the stable `error` code (`city.errors.not_found` → `CITY_NOT_FOUND`).
 *
 * @example throw AppException.notFound('city.errors.not_found');
 */
export class AppException extends HttpException {
  static readonly badRequest = factory(HttpStatus.BAD_REQUEST);
  static readonly unauthorized = factory(HttpStatus.UNAUTHORIZED);
  static readonly forbidden = factory(HttpStatus.FORBIDDEN);
  static readonly notFound = factory(HttpStatus.NOT_FOUND);
  static readonly conflict = factory(HttpStatus.CONFLICT);
  static readonly unprocessable = factory(HttpStatus.UNPROCESSABLE_ENTITY);
  static readonly tooManyRequests = factory(HttpStatus.TOO_MANY_REQUESTS);
  static readonly unavailable = factory(HttpStatus.SERVICE_UNAVAILABLE);

  readonly code: string;

  /** The fields that failed validation. */
  fields: FieldError[] = [];

  constructor(
    statusCode: HttpStatus,
    readonly key: ErrorKey,
    readonly args?: Record<string, string | number>,
  ) {
    const code = toErrorCode(key);
    super(code, statusCode);
    this.code = code;
  }

  static validationFailed(fields: FieldError[]): AppException {
    const exception = AppException.badRequest('common.errors.validation_failed');
    exception.fields = fields;
    return exception;
  }

  /** Attaches the original error, which is logged and never sent to the client. */
  because(cause: unknown): this {
    this.cause = cause;
    return this;
  }
}

function factory(statusCode: HttpStatus) {
  return <K extends ErrorKey>(key: K, ...[args]: ErrorArgs<K>): AppException =>
    new AppException(statusCode, key, args);
}

function toErrorCode(key: ErrorKey): string {
  return key
    .replace(/^common\.errors\./, '')
    .replace('.errors.', '_')
    .toUpperCase();
}
