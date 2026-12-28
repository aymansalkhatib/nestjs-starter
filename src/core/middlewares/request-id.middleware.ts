import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const REQUEST_ID_HEADER = 'x-request-id';

// Anything else could inject text into the logs.
const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Keeps the request id set by the caller or the gateway, or creates one, and sends it back. */
export function requestId(request: Request, response: Response, next: NextFunction): void {
  const inbound = request.get(REQUEST_ID_HEADER) ?? '';
  request.requestId = UUID_PATTERN.test(inbound) ? inbound : randomUUID();
  response.setHeader(REQUEST_ID_HEADER, request.requestId);
  next();
}
