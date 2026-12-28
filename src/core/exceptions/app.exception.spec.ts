import { AppException } from './app.exception';

describe('AppException', () => {
  it.each([
    [AppException.notFound('storage.errors.file_not_found'), 404, 'STORAGE_FILE_NOT_FOUND'],
    [AppException.unauthorized('auth.errors.invalid_token'), 401, 'AUTH_INVALID_TOKEN'],
    [AppException.badRequest('common.errors.invalid_data'), 400, 'INVALID_DATA'],
  ])('derives the status and the code of %s', (exception, statusCode, code) => {
    expect(exception.getStatus()).toBe(statusCode);
    expect(exception.code).toBe(code);
  });

  it('keeps the values of the message and the original error', () => {
    const cause = new Error('socket closed');
    const exception = AppException.tooManyRequests('otp.errors.resend_cooldown', {
      seconds: 30,
    }).because(cause);

    expect(exception).toMatchObject({ args: { seconds: 30 }, cause });
  });
});
