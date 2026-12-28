import { firstValueFrom, of } from 'rxjs';

import { createExecutionContext, createRequest } from 'test-utils/test-helpers';

import { SnakeCaseInterceptor } from './snake-case.interceptor';

describe('SnakeCaseInterceptor', () => {
  const respond = (headers: Record<string, string>, value: unknown) =>
    firstValueFrom(
      new SnakeCaseInterceptor().intercept(createExecutionContext(createRequest(headers)), {
        handle: () => of(value),
      }),
    );

  it('renames the keys when the client asks for it', async () => {
    const response = await respond({ 'x-case-format': 'Snake' }, { firstName: 'a' });

    expect(response).toEqual({ first_name: 'a' });
  });

  it('leaves the response alone otherwise', async () => {
    const value = { firstName: 'a' };

    await expect(respond({}, value)).resolves.toBe(value);
  });
});
