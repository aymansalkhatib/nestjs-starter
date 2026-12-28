import { ArgumentsHost, Catch, ExceptionFilter, Injectable, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

import { AppConfigService, Environment } from 'infrastructure/config';
import { Translator } from 'infrastructure/i18n';
import { toSnakeCase, toSnakeCaseKeys } from 'shared/utils/case-converter.util';

import { wantsSnakeCase } from '../interceptors/snake-case.interceptor';
import { AppException, FieldError } from './app.exception';
import { toAppException } from './to-app-exception';

/** Body of every error response, whatever raised the error. */
export interface ErrorResponse {
  statusCode: number;
  /** Stable code for clients to branch on. */
  error: string;
  /** One translated sentence, ready to show to the user. */
  message: string;
  /** The fields that failed validation. Empty for any other error. */
  errors: FieldError[];
}

/**
 * Gives every error the same body. In development it also carries a `context` with the
 * stack, unless the request sends `x-developer-mode: false`.
 */
@Injectable()
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(
    private readonly config: AppConfigService,
    private readonly translator: Translator,
  ) {}

  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const exception = toAppException(error);

    this.log(exception, request);
    // Part of a file may be on its way already, and then no other answer can follow.
    if (response.headersSent) return;

    const body = this.toResponse(exception, request);
    response.status(body.statusCode).json(wantsSnakeCase(request) ? toSnakeCaseKeys(body) : body);
  }

  private toResponse(exception: AppException, request: Request): ErrorResponse {
    const { code, key, args, fields } = exception;
    return {
      statusCode: exception.getStatus(),
      error: code,
      message: fields[0]?.message ?? this.translator.trDynamic(key, args),
      // A field name is a value here, but the client knows it in the format it sent.
      errors: wantsSnakeCase(request)
        ? fields.map(({ field, message }) => ({ field: toSnakeCase(field), message }))
        : fields,
      ...(this.isDeveloperMode(request) && { context: describeRequest(exception, request) }),
    };
  }

  private log(exception: AppException, request: Request): void {
    const statusCode = exception.getStatus();
    const summary = `[${request.requestId}] ${request.method} ${pathOf(request)} → ${statusCode} ${exception.code}`;

    // A 4xx is the client's mistake: one line is enough. A 5xx is ours.
    if (statusCode < 500) this.logger.warn(summary);
    else this.logger.error(summary, stackOf(exception));
  }

  private isDeveloperMode(request: Request): boolean {
    return (
      this.config.get('NODE_ENV') === Environment.DEVELOPMENT &&
      request.get('x-developer-mode') !== 'false'
    );
  }
}

function describeRequest(exception: AppException, request: Request) {
  return {
    timestamp: new Date().toISOString(),
    method: request.method,
    path: pathOf(request),
    stack: stackOf(exception),
  };
}

// The query string stays out of logs and responses: it can hold a signed-URL token.
function pathOf(request: Request): string {
  return request.originalUrl.split('?', 1)[0];
}

function stackOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const query = error instanceof QueryFailedError ? `\nQuery: ${error.query}` : '';
  const cause = error.cause ? `\nCaused by: ${stackOf(error.cause)}` : '';
  return `${error.stack}${query}${cause}`;
}
