import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';

import { AppException } from 'core/exceptions/app.exception';

import { FileValidator } from './file-validator';
import { ImageOptimizer } from './image-optimizer';
import { StorageProvider } from './storage.provider';
import {
  AccessUrl,
  FileExtension,
  FileRules,
  MIME_TYPES,
  StoredFile,
  UploadInput,
  UploadOptions,
  Visibility,
} from './storage.types';

const DEFAULT_RULES: FileRules = {
  allowedExtensions: ['png', 'jpg', 'jpeg', 'webp'],
  maxSize: '10MB',
};
const SIGNED_URL_TTL_SECONDS = 3600;

/** The only storage class feature code uses. */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  constructor(
    private readonly provider: StorageProvider,
    private readonly validator: FileValidator,
    private readonly imageOptimizer: ImageOptimizer,
  ) {}

  /** Validates, optimizes and saves one file. Accepts undefined: the request may hold no file. */
  async upload(file: UploadInput | undefined, options: UploadOptions): Promise<StoredFile> {
    const { visibility, folder, optimizeImage = true, ...rules } = options;
    if (!file) throw AppException.unprocessable('storage.errors.file_required');

    let content = file.buffer;
    let extension = await this.validator.validate(file, { ...DEFAULT_RULES, ...rules });
    if (optimizeImage && isImage(extension)) {
      content = await this.imageOptimizer.optimize(content);
      extension = 'jpeg';
    }

    // The original name never reaches the key: it can hold any character, personal
    // data, or a path.
    const key = `${visibility}/${folder}/${randomUUID()}.${extension}`;
    const mimeType = MIME_TYPES[extension];
    await this.provider.save(key, content, mimeType);
    return { key, mimeType, size: content.length };
  }

  read(key: string): Promise<Buffer> {
    return this.provider.read(key);
  }

  exists(key: string): Promise<boolean> {
    return this.provider.exists(key);
  }

  delete(key: string): Promise<void> {
    return this.provider.delete(key);
  }

  /** Deletes a file nothing refers to any more. A failure is logged: the request is already done. */
  async discard(key: string | null): Promise<void> {
    if (!key) return;
    try {
      await this.provider.delete(key);
    } catch (error) {
      this.logger.warn(`Could not delete ${key}, remove it by hand: ${String(error)}`);
    }
  }

  async getAccessUrl(key: string, ttlSeconds?: number): Promise<AccessUrl> {
    const [access] = await this.getAccessUrls([key], ttlSeconds);
    return access;
  }

  /** Signs every private key in one call, so a page of results costs one round trip. */
  async getAccessUrls(keys: string[], ttlSeconds = SIGNED_URL_TTL_SECONDS): Promise<AccessUrl[]> {
    const privateKeys = keys.filter((key) => !isPublic(key));
    const signedUrls = privateKeys.length
      ? await this.provider.signUrls(privateKeys, ttlSeconds)
      : [];
    const signedByKey = new Map(privateKeys.map((key, index) => [key, signedUrls[index]]));
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    return keys.map((key) => {
      const signedUrl = signedByKey.get(key);
      return signedUrl ? { url: signedUrl, expiresAt } : { url: this.provider.getPublicUrl(key) };
    });
  }
}

function isPublic(key: string): boolean {
  return key.startsWith(`${Visibility.PUBLIC}/`);
}

function isImage(extension: FileExtension): boolean {
  return MIME_TYPES[extension].startsWith('image/');
}
