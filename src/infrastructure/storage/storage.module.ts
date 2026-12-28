import { Global, Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { createClient } from '@supabase/supabase-js';

import { AppConfigService, StorageDriver } from '../config';
import { toBytes } from './file-size.util';
import { FileValidator } from './file-validator';
import { ImageOptimizer } from './image-optimizer';
import { LocalStorageController } from './local-storage.controller';
import { LocalStorageProvider } from './local-storage.provider';
import { LocalUrlSigner } from './local-url.signer';
import { StorageProvider } from './storage.provider';
import { StorageService } from './storage.service';
import { Visibility } from './storage.types';
import { SupabaseStorageProvider } from './supabase-storage.provider';

@Global()
@Module({
  imports: [
    // Defaults of every FileInterceptor. Multer holds a request in memory, so each part of it
    // is bounded; `maxSize` of an upload is the friendlier limit for people.
    MulterModule.register({
      limits: { files: 1, fileSize: toBytes('25MB'), fields: 20, fieldSize: toBytes('64KB') },
      defParamCharset: 'utf8',
    }),
  ],
  controllers: [LocalStorageController],
  providers: [
    FileValidator,
    ImageOptimizer,
    StorageService,
    {
      provide: LocalUrlSigner,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) =>
        new LocalUrlSigner(config.get('STORAGE_LOCAL_SIGNING_SECRET') ?? ''),
    },
    {
      provide: StorageProvider,
      inject: [AppConfigService, LocalUrlSigner],
      useFactory: createStorageProvider,
    },
  ],
  exports: [MulterModule, StorageService],
})
export class StorageModule {}

function createStorageProvider(config: AppConfigService, signer: LocalUrlSigner): StorageProvider {
  if (config.get('STORAGE_DRIVER') === StorageDriver.LOCAL) {
    return new LocalStorageProvider(
      config.get('STORAGE_LOCAL_PATH')!,
      config.get('APP_URL'),
      signer,
    );
  }

  const client = createClient(
    config.get('STORAGE_SUPABASE_URL')!,
    config.get('STORAGE_SUPABASE_SECRET_KEY')!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  return new SupabaseStorageProvider(client, {
    [Visibility.PUBLIC]: config.get('STORAGE_SUPABASE_BUCKET_PUBLIC')!,
    [Visibility.PRIVATE]: config.get('STORAGE_SUPABASE_BUCKET_PRIVATE')!,
  });
}
