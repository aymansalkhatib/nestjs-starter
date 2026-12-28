import { HttpException, HttpStatus } from '@nestjs/common';
import { I18nValidationError, I18nValidationException } from 'nestjs-i18n';
import { QueryFailedError } from 'typeorm';

import { getSqlState, SqlState } from 'infrastructure/database';
import { Translator } from 'infrastructure/i18n';

import { AppException, ErrorKey, FieldError } from './app.exception';

/** Failures raised by Nest, the body parser, Multer or the rate limiter. */
const FRAMEWORK_ERRORS: Partial<Record<number, ErrorKey>> = {
  [HttpStatus.UNAUTHORIZED]: 'auth.errors.invalid_token',
  [HttpStatus.FORBIDDEN]: 'common.errors.forbidden',
  [HttpStatus.NOT_FOUND]: 'common.errors.route_not_found',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'common.errors.payload_too_large',
  [HttpStatus.TOO_MANY_REQUESTS]: 'common.errors.too_many_requests',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'common.errors.service_unavailable',
};

/** Constraints no service checked first. Any other database error is a bug: a plain 500. */
const DATABASE_ERRORS: Record<string, [HttpStatus, ErrorKey]> = {
  [SqlState.UNIQUE_VIOLATION]: [HttpStatus.CONFLICT, 'common.errors.duplicate_record'],
  [SqlState.FOREIGN_KEY_VIOLATION]: [HttpStatus.CONFLICT, 'common.errors.related_record'],
  [SqlState.RESTRICT_VIOLATION]: [HttpStatus.CONFLICT, 'common.errors.related_record'],
  [SqlState.CHECK_VIOLATION]: [HttpStatus.BAD_REQUEST, 'common.errors.invalid_data'],
  [SqlState.INVALID_TEXT_REPRESENTATION]: [HttpStatus.BAD_REQUEST, 'common.errors.invalid_data'],
  [SqlState.NOT_NULL_VIOLATION]: [HttpStatus.BAD_REQUEST, 'common.errors.invalid_data'],
  [SqlState.NUMERIC_VALUE_OUT_OF_RANGE]: [HttpStatus.BAD_REQUEST, 'common.errors.invalid_data'],
  [SqlState.STRING_DATA_RIGHT_TRUNCATION]: [HttpStatus.BAD_REQUEST, 'common.errors.invalid_data'],
  // A NUL character, which JSON and a URL can carry but no Postgres text can hold.
  [SqlState.CHARACTER_NOT_IN_REPERTOIRE]: [HttpStatus.BAD_REQUEST, 'common.errors.invalid_data'],
  [SqlState.UNTRANSLATABLE_CHARACTER]: [HttpStatus.BAD_REQUEST, 'common.errors.invalid_data'],
};

/** Turns anything that was thrown into the one exception the filter answers with. */
export function toAppException(error: unknown): AppException {
  if (error instanceof AppException) return error;
  if (error instanceof I18nValidationException) {
    return AppException.validationFailed(toFieldErrors(error.errors));
  }

  const [statusCode, key] = describe(error);
  return new AppException(statusCode, key).because(error);
}

function describe(error: unknown): [HttpStatus, ErrorKey] {
  if (error instanceof HttpException) {
    const statusCode = error.getStatus();
    const fallback =
      statusCode < 500 ? 'common.errors.invalid_request' : 'common.errors.internal_error';
    return [statusCode, FRAMEWORK_ERRORS[statusCode] ?? fallback];
  }
  const databaseError =
    error instanceof QueryFailedError ? DATABASE_ERRORS[getSqlState(error) ?? ''] : undefined;
  return databaseError ?? [HttpStatus.INTERNAL_SERVER_ERROR, 'common.errors.internal_error'];
}

/**
 * Failures that explain the others, most basic first: a missing field is reported as
 * required, not as too short.
 */
const BASIC_CONSTRAINTS = [
  'isDefined',
  'isString',
  'isInt',
  'isBoolean',
  'isArray',
  'isDate',
  'isDateOnly',
];

/** One error per field, with the full path of nested fields. */
function toFieldErrors(errors: I18nValidationError[], parentPath = ''): FieldError[] {
  return errors.flatMap(({ property, constraints = {}, children = [] }) => {
    const field = `${parentPath}${property}`;
    const message = selectMessage(property, constraints);
    return [...(message ? [{ field, message }] : []), ...toFieldErrors(children, `${field}.`)];
  });
}

function selectMessage(property: string, constraints: Record<string, string>): string | undefined {
  // Raised by the pipe itself, in English. Every other message comes from a decorator.
  if ('whitelistValidation' in constraints) {
    return Translator.trStatic('common.validation.unknown_field', { property });
  }
  const basic = BASIC_CONSTRAINTS.find((name) => name in constraints);
  return basic ? constraints[basic] : Object.values(constraints)[0];
}
