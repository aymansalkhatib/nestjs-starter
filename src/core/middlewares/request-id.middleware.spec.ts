import type { Request, Response } from 'express';

import { createRequest } from 'test-utils/test-helpers';

import { requestId } from './request-id.middleware';

describe('requestId', () => {
  const setHeader = jest.fn();
  const run = (headers: Record<string, string> = {}) => {
    const request = createRequest(headers) as unknown as Request;
    requestId(request, { setHeader } as unknown as Response, jest.fn());
    return request.requestId;
  };

  it('keeps the id of the caller and sends it back', () => {
    const id = '018f3c1e-7b1f-7c55-9f0e-0a1b2c3d4e5f';

    expect(run({ 'x-request-id': id })).toBe(id);
    expect(setHeader).toHaveBeenCalledWith('x-request-id', id);
  });

  it.each([undefined, { 'x-request-id': 'forged\nlog line' }])('creates one for %p', (headers) => {
    expect(run(headers)).toMatch(/^[0-9a-f-]{36}$/);
  });
});
