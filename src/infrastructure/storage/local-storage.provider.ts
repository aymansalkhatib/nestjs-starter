import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

import { AppException } from 'core/exceptions/app.exception';

import { LocalUrlSigner } from './local-url.signer';
import { StorageProvider } from './storage.provider';

export const LOCAL_STORAGE_ROUTE = 'storage';

/** Keeps files on the disk of the server: development, or one instance with a volume. */
export class LocalStorageProvider extends StorageProvider {
  private readonly root: string;

  constructor(
    path: string,
    private readonly appUrl: string,
    private readonly signer: LocalUrlSigner,
  ) {
    super();
    this.root = resolve(path);
  }

  async save(key: string, content: Buffer): Promise<void> {
    const path = this.pathOf(key);
    try {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, content);
    } catch (error) {
      throw AppException.unavailable('storage.errors.unavailable').because(error);
    }
  }

  async read(key: string): Promise<Buffer> {
    try {
      return await readFile(this.pathOf(key));
    } catch (error) {
      throw AppException.notFound('storage.errors.file_not_found').because(error);
    }
  }

  async delete(key: string): Promise<void> {
    await rm(this.pathOf(key), { force: true });
  }

  async exists(key: string): Promise<boolean> {
    try {
      await access(this.pathOf(key));
      return true;
    } catch {
      return false;
    }
  }

  getPublicUrl(key: string): string {
    return new URL(`${LOCAL_STORAGE_ROUTE}/${key}`, this.appUrl).href;
  }

  signUrls(keys: string[], ttlSeconds: number): Promise<string[]> {
    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
    return Promise.resolve(
      keys.map((key) => {
        const url = new URL(this.getPublicUrl(key));
        url.searchParams.set('expires', String(expiresAt));
        url.searchParams.set('signature', this.signer.sign(key, expiresAt));
        return url.href;
      }),
    );
  }

  private pathOf(key: string): string {
    const path = resolve(this.root, key);
    if (!path.startsWith(this.root + sep))
      throw AppException.notFound('storage.errors.file_not_found');
    return path;
  }
}
