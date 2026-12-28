import { resolve } from 'node:path';
import { Controller, Get, Param, Query, Res, VERSION_NEUTRAL } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';

import { Public } from 'core/decorators/public.decorator';
import { AppException } from 'core/exceptions/app.exception';

import { AppConfigService, StorageDriver } from '../config';
import { LOCAL_STORAGE_ROUTE } from './local-storage.provider';
import { LocalUrlSigner } from './local-url.signer';
import { Visibility } from './storage.types';

/** Serves the files of LocalStorageProvider. Answers 404 with any other storage driver. */
@Public()
@SkipThrottle()
@Controller({ path: LOCAL_STORAGE_ROUTE, version: VERSION_NEUTRAL })
export class LocalStorageController {
  constructor(
    private readonly config: AppConfigService,
    private readonly signer: LocalUrlSigner,
  ) {}

  @Get('public/*path')
  findPublic(@Param('path') segments: string[], @Res() response: Response): Promise<void> {
    // Every upload gets a new key, so a URL always answers with the same content.
    return this.send(response, Visibility.PUBLIC, segments, 'public, max-age=31536000, immutable');
  }

  @Get('private/*path')
  findPrivate(
    @Param('path') segments: string[],
    @Query('expires') expires: string,
    @Query('signature') signature: string,
    @Res() response: Response,
  ): Promise<void> {
    const key = [Visibility.PRIVATE, ...segments].join('/');
    if (!this.signer.verify(key, Number(expires), String(signature))) {
      throw AppException.forbidden('storage.errors.link_invalid');
    }
    return this.send(response, Visibility.PRIVATE, segments, 'private, no-store');
  }

  private send(
    response: Response,
    visibility: Visibility,
    segments: string[],
    cacheControl: string,
  ): Promise<void> {
    if (this.config.get('STORAGE_DRIVER') !== StorageDriver.LOCAL) {
      throw AppException.notFound('storage.errors.file_not_found');
    }

    // sendFile confines the path to `root`, answers Range and conditional requests, and sets
    // `headers` only when it finds the file: a 404 must not be cached.
    const options = {
      root: resolve(this.config.get('STORAGE_LOCAL_PATH')!, visibility),
      cacheControl: false,
      headers: { 'Cache-Control': cacheControl },
    };
    return new Promise((done, fail) => {
      response.sendFile(segments.join('/'), options, (error?: Error) => {
        if (error) fail(AppException.notFound('storage.errors.file_not_found').because(error));
        else done();
      });
    });
  }
}
