import { Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

import { Environment } from 'infrastructure/config';
import {
  createConfigMock,
  createExecutionContext,
  createRequest,
  createTranslatorMock,
} from 'test-utils/test-helpers';

import { AppException } from './app.exception';
import { GlobalExceptionFilter } from './global-exception.filter';

describe('GlobalExceptionFilter', () => {
  const response = { headersSent: false, status: jest.fn().mockReturnThis(), json: jest.fn() };
  const warn = jest.spyOn(Logger.prototype, 'warn');
  const error = jest.spyOn(Logger.prototype, 'error');

  beforeEach(() => {
    jest.clearAllMocks();
    response.headersSent = false;
  });

  const handle = (exception: unknown, { env = Environment.PRODUCTION, headers = {} } = {}) => {
    const filter = new GlobalExceptionFilter(
      createConfigMock({ NODE_ENV: env }),
      createTranslatorMock(),
    );
    const request = createRequest(headers, {
      method: 'GET',
      originalUrl: '/api/v1/orders/9?token=secret',
      requestId: 'request-1',
    });
    filter.catch(exception, createExecutionContext(request, response));
    return response.json.mock.calls[0]?.[0];
  };

  it('answers with the shared body', () => {
    expect(handle(AppException.notFound('storage.errors.file_not_found'))).toEqual({
      statusCode: 404,
      error: 'STORAGE_FILE_NOT_FOUND',
      message: 'storage.errors.file_not_found',
      errors: [],
    });
    expect(response.status).toHaveBeenCalledWith(404);
  });

  it('shows the first invalid field as the message', () => {
    const fields = [
      { field: 'phone', message: 'Phone number is required.' },
      { field: 'code', message: 'Verification code is required.' },
    ];

    expect(handle(AppException.validationFailed(fields))).toMatchObject({
      message: 'Phone number is required.',
      errors: fields,
    });
  });

  it('names the fields the way the client wrote them', () => {
    const fields = [{ field: 'items.0.productName', message: 'Name is required.' }];
    const headers = { 'x-case-format': 'snake' };

    expect(handle(AppException.validationFailed(fields), { headers })).toMatchObject({
      status_code: 400,
      errors: [{ field: 'items.0.product_name', message: 'Name is required.' }],
    });
  });

  it('adds a context in development only, and lets the request turn it off', () => {
    const exception = new Error('boom');
    const env = Environment.DEVELOPMENT;

    expect(handle(exception, { env })).toMatchObject({
      context: {
        path: '/api/v1/orders/9',
        stack: expect.stringContaining('Caused by: Error: boom'),
      },
    });
    response.json.mockClear();
    expect(handle(exception, { env, headers: { 'x-developer-mode': 'false' } })).not.toHaveProperty(
      'context',
    );
    response.json.mockClear();
    expect(handle(exception)).not.toHaveProperty('context');
  });

  it('logs one line for a client error, and the stack for ours, never the query string', () => {
    handle(AppException.notFound('storage.errors.file_not_found'));
    expect(warn).toHaveBeenCalledWith(
      '[request-1] GET /api/v1/orders/9 → 404 STORAGE_FILE_NOT_FOUND',
    );
    expect(error).not.toHaveBeenCalled();

    handle(new Error('boom'));
    expect(error).toHaveBeenCalledWith(
      '[request-1] GET /api/v1/orders/9 → 500 INTERNAL_ERROR',
      expect.stringContaining('boom'),
    );
  });

  it('logs the query that failed, without its parameters', () => {
    const cause = new Error('column "colour" does not exist');
    handle(new QueryFailedError('SELECT colour WHERE phone = $1', ['+963936000001'], cause));

    const [[, stack]] = error.mock.calls as [string, string][];
    expect(stack).toContain('Query: SELECT colour WHERE phone = $1');
    expect(stack).not.toContain('+963936000001');
  });

  it('only logs when part of the response was already sent', () => {
    response.headersSent = true;

    handle(new Error('boom'));

    expect(error).toHaveBeenCalled();
    expect(response.json).not.toHaveBeenCalled();
  });
});
