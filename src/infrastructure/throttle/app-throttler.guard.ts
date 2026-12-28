import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerRequest } from '@nestjs/throttler';

import { THROTTLER_METADATA, ThrottlerName } from './throttle.decorators';

/**
 * Applies exactly one budget per route: the one its decorator names, or the
 * default. The base guard would apply all of them, holding every route to the
 * strictest limit.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected override handleRequest(request: ThrottlerRequest): Promise<boolean> {
    const { throttler, context } = request;
    if (throttler.name !== this.resolveThrottler(context)) return Promise.resolve(true);

    // The library appends any other name to the headers: `Retry-After-auth` means nothing to
    // a client, `Retry-After` does.
    return super.handleRequest({ ...request, throttler: { ...throttler, name: 'default' } });
  }

  private resolveThrottler(context: ExecutionContext): ThrottlerName {
    const name = this.reflector.getAllAndOverride<ThrottlerName | undefined>(THROTTLER_METADATA, [
      context.getHandler(),
      context.getClass(),
    ]);
    return name ?? ThrottlerName.DEFAULT;
  }
}
