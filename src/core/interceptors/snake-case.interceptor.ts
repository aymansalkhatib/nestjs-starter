import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { map, Observable } from 'rxjs';

import { toSnakeCaseKeys } from 'shared/utils/case-converter.util';

const CASE_FORMAT_HEADER = 'x-case-format';

/** True when the client asked for snake_case with `X-Case-Format: snake`. */
export function wantsSnakeCase(request: Request): boolean {
  return request.get(CASE_FORMAT_HEADER)?.toLowerCase() === 'snake';
}

@Injectable()
export class SnakeCaseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    if (!wantsSnakeCase(request)) return next.handle();
    return next.handle().pipe(map(toSnakeCaseKeys));
  }
}
