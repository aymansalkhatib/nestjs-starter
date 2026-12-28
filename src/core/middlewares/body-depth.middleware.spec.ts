import type { Request, Response } from 'express';

import { limitBodyDepth } from './body-depth.middleware';

describe('limitBodyDepth', () => {
  const next = jest.fn();
  const run = (body: unknown) => limitBodyDepth({ body } as Request, {} as Response, next);
  const nest = (levels: number): unknown[] => JSON.parse('['.repeat(levels) + ']'.repeat(levels));

  beforeEach(() => next.mockClear());

  it.each([
    ['no body', undefined],
    ['an ordinary body', { items: [{ product: { id: 1 } }], note: null }],
    ['20 levels', nest(20)],
  ])('lets %s through', (_, body) => {
    run(body);

    expect(next).toHaveBeenCalledWith();
  });

  it.each([21, 200_000])('refuses %i levels', (levels) => {
    expect(() => run({ field: nest(levels - 1) })).toThrow(
      expect.objectContaining({ code: 'INVALID_REQUEST' }),
    );
    expect(next).not.toHaveBeenCalled();
  });
});
