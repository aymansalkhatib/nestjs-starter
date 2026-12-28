import type { NextFunction, Request, Response } from 'express';

import { toCamelCaseKeys } from 'shared/utils/case-converter.util';

import { wantsSnakeCase } from '../interceptors/snake-case.interceptor';

/** Lets a client that sends `X-Case-Format: snake` write its body and query in snake_case. */
export function camelCaseRequest(request: Request, _response: Response, next: NextFunction): void {
  if (wantsSnakeCase(request)) {
    request.body = toCamelCaseKeys(request.body);
    // Express 5 computes `query` in a getter, so it can only be redefined.
    Object.defineProperty(request, 'query', { value: toCamelCaseKeys(request.query) });
  }
  next();
}
