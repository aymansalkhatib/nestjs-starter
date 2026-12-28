import type { NextFunction, Request, Response } from 'express';

import { AppException } from '../exceptions/app.exception';

// Far more than any DTO has.
const MAX_DEPTH = 20;

/**
 * Refuses a body nested deeper than any DTO. A few kilobytes of `[` are enough to overflow
 * the stack of whatever walks through it, validation included.
 */
export function limitBodyDepth(request: Request, _response: Response, next: NextFunction): void {
  if (isDeeperThan(MAX_DEPTH, request.body)) {
    throw AppException.badRequest('common.errors.invalid_request');
  }
  next();
}

function isDeeperThan(levels: number, value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  return levels === 0 || Object.values(value).some((nested) => isDeeperThan(levels - 1, nested));
}
