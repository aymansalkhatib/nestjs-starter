import { Reflector } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerRequest } from '@nestjs/throttler';

import { createExecutionContext } from 'test-utils/test-helpers';

import { AppThrottlerGuard } from './app-throttler.guard';
import { ThrottlerName } from './throttle.decorators';

type Handler = { handleRequest(request: ThrottlerRequest): Promise<boolean> };

describe('AppThrottlerGuard', () => {
  const applyBudget = jest
    .spyOn(ThrottlerGuard.prototype as unknown as Handler, 'handleRequest')
    .mockResolvedValue(true);

  beforeEach(() => applyBudget.mockClear());

  it.each([
    [undefined, ThrottlerName.DEFAULT],
    [ThrottlerName.AUTH, ThrottlerName.AUTH],
    [ThrottlerName.UPLOAD, ThrottlerName.UPLOAD],
  ])('on a route marked %p, applies the %s budget alone', async (marker, expected) => {
    const reflector = { getAllAndOverride: () => marker } as unknown as Reflector;
    const guard = new AppThrottlerGuard([], {} as never, reflector) as unknown as Handler;

    const names = Object.values(ThrottlerName);
    for (const [limit, name] of names.entries()) {
      const request = { throttler: { name, limit }, context: createExecutionContext() };
      await guard.handleRequest(request as unknown as ThrottlerRequest);
    }

    // Always under the name `default`, which gives the headers their standard names.
    const applied = applyBudget.mock.calls.map(([{ throttler }]) => throttler);
    expect(applied).toEqual([{ name: 'default', limit: names.indexOf(expected) }]);
  });
});
