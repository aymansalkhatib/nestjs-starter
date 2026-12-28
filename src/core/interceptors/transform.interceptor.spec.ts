import { StreamableFile } from '@nestjs/common';
import { firstValueFrom, of } from 'rxjs';

import { createExecutionContext } from 'test-utils/test-helpers';

import { TransformInterceptor } from './transform.interceptor';

describe('TransformInterceptor', () => {
  const respond = (value: unknown) =>
    firstValueFrom(
      new TransformInterceptor().intercept(createExecutionContext(), { handle: () => of(value) }),
    );

  it.each([[{ id: 1 }], [[1, 2]], ['text'], [0], [false]])('wraps %p in data', async (value) => {
    await expect(respond(value)).resolves.toEqual({ data: value });
  });

  it('answers with null data when a handler returns nothing', async () => {
    await expect(respond(undefined)).resolves.toEqual({ data: null });
  });

  it('leaves a page as it is', async () => {
    const page = { data: [1], pagination: { total: 1 } };

    await expect(respond(page)).resolves.toBe(page);
  });

  it('wraps a DTO that happens to have a data field', async () => {
    await expect(respond({ data: 1, kind: 'x' })).resolves.toEqual({
      data: { data: 1, kind: 'x' },
    });
  });

  it('does not touch a file', async () => {
    const file = new StreamableFile(Buffer.from('x'));

    await expect(respond(file)).resolves.toBe(file);
  });
});
