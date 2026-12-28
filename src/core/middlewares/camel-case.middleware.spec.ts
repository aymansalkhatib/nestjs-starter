import type { Request, Response } from 'express';

import { createRequest } from 'test-utils/test-helpers';

import { camelCaseRequest } from './camel-case.middleware';

describe('camelCaseRequest', () => {
  const next = jest.fn();
  const run = (headers: Record<string, string>) => {
    const request = createRequest(headers, {
      body: { first_name: 'a', nested: { created_at: 1 } },
      query: { sort_by: 'name' },
    });
    camelCaseRequest(request as unknown as Request, {} as Response, next);
    return request;
  };

  it('renames the body and the query when the client writes snake_case', () => {
    expect(run({ 'x-case-format': 'snake' })).toMatchObject({
      body: { firstName: 'a', nested: { createdAt: 1 } },
      query: { sortBy: 'name' },
    });
    expect(next).toHaveBeenCalled();
  });

  it('leaves the request alone otherwise', () => {
    expect(run({})).toMatchObject({ body: { first_name: 'a' }, query: { sort_by: 'name' } });
  });
});
