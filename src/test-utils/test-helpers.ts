import { ExecutionContext } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { AppConfigService, EnvironmentConfig } from 'infrastructure/config';
import { Translator } from 'infrastructure/i18n';

/** Config that answers with the given variables only. */
export function createConfigMock(env: Partial<EnvironmentConfig>): AppConfigService {
  return new AppConfigService(env as EnvironmentConfig);
}

/** Translator that returns the key, so a test can assert which message was chosen. */
export function createTranslatorMock(): Translator {
  const echoKey = (key: string): string => key;
  return { tr: jest.fn(echoKey), trDynamic: jest.fn(echoKey) } as unknown as Translator;
}

/** An Express request with the given headers, for code that reads them with `request.get`. */
export function createRequest(headers: Record<string, string> = {}, fields: object = {}) {
  return { headers, get: (name: string) => headers[name.toLowerCase()], ...fields };
}

/** HTTP context around a request and a response, for guards, interceptors and filters. */
export function createExecutionContext(
  request: object = createRequest(),
  response: object = {},
): ExecutionContext {
  return {
    getClass: () => class {},
    getHandler: () => () => undefined,
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => response }),
  } as unknown as ExecutionContext;
}

/** Reads a payload into a DTO the way a request is read, and lists the fields that fail. */
export function validateDto<T extends object>(dtoClass: new () => T, payload: object) {
  const dto = plainToInstance(dtoClass, payload);
  return { dto, invalidFields: validateSync(dto).map(({ property }) => property) };
}
