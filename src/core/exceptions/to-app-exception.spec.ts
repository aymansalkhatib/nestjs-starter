import {
  ForbiddenException,
  ImATeapotException,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { I18nValidationException } from 'nestjs-i18n';
import { QueryFailedError } from 'typeorm';

import { AppException } from './app.exception';
import { toAppException } from './to-app-exception';

const queryError = (code: string) =>
  new QueryFailedError('INSERT ...', [], Object.assign(new Error('failed'), { code }));

describe('toAppException', () => {
  it('returns an AppException as it is', () => {
    const exception = AppException.notFound('storage.errors.file_not_found');

    expect(toAppException(exception)).toBe(exception);
  });

  it.each([
    ['an unknown route', new NotFoundException(), 404, 'ROUTE_NOT_FOUND'],
    ['a guard that says no', new ForbiddenException(), 403, 'FORBIDDEN'],
    ['a large body', new PayloadTooLargeException(), 413, 'PAYLOAD_TOO_LARGE'],
    ['a failed health check', new ServiceUnavailableException(), 503, 'SERVICE_UNAVAILABLE'],
    ['a status without its own message', new ImATeapotException(), 418, 'INVALID_REQUEST'],
    ['a duplicate row', queryError('23505'), 409, 'DUPLICATE_RECORD'],
    ['a referenced row', queryError('23503'), 409, 'RELATED_RECORD'],
    ['a referenced row, in Postgres 18', queryError('23001'), 409, 'RELATED_RECORD'],
    ['a value the column refuses', queryError('22001'), 400, 'INVALID_DATA'],
    ['a NUL character', queryError('22021'), 400, 'INVALID_DATA'],
    ['a query that is wrong', queryError('42703'), 500, 'INTERNAL_ERROR'],
    ['any other error', new Error('boom'), 500, 'INTERNAL_ERROR'],
    ['something that is not an error', 'boom', 500, 'INTERNAL_ERROR'],
  ])('converts %s', (_, error, statusCode, code) => {
    const exception = toAppException(error);

    expect(exception.getStatus()).toBe(statusCode);
    expect(exception.code).toBe(code);
    expect(exception.cause).toBe(error);
  });

  it('reports one error per field: the most basic one, with the path of nested fields', () => {
    const exception = toAppException(
      new I18nValidationException([
        {
          property: 'username',
          constraints: { maxLength: 'too long', isDefined: 'required', isString: 'not text' },
        },
        {
          property: 'address',
          children: [{ property: 'city', constraints: { minLength: 'too short' } }],
        },
      ]),
    );

    expect(exception.code).toBe('VALIDATION_FAILED');
    expect(exception.fields).toEqual([
      { field: 'username', message: 'required' },
      { field: 'address.city', message: 'too short' },
    ]);
  });

  it('gives the English message of the pipe for an unknown field a translation', () => {
    const constraints = { whitelistValidation: 'property isAdmin should not exist' };
    const exception = toAppException(
      new I18nValidationException([{ property: 'isAdmin', constraints }]),
    );

    expect(exception.fields).toEqual([
      { field: 'isAdmin', message: 'common.validation.unknown_field' },
    ]);
  });
});
