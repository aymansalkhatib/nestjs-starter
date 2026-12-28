import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { map, Observable } from 'rxjs';

import { PaginatedResponse } from 'core/pagination/paginated-response.interface';

/** Wraps every successful response as `{ data }`. A page already is `{ data, pagination }`. */
@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((response: unknown) => {
        if (response instanceof StreamableFile || isPaginated(response)) return response;
        return { data: response ?? null };
      }),
    );
  }
}

function isPaginated(response: unknown): response is PaginatedResponse<unknown> {
  return (
    typeof response === 'object' &&
    response !== null &&
    'data' in response &&
    'pagination' in response
  );
}
