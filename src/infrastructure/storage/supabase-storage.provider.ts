import { SupabaseClient } from '@supabase/supabase-js';

import { AppException } from 'core/exceptions/app.exception';

import { StorageProvider } from './storage.provider';
import { Visibility } from './storage.types';

type Buckets = Record<Visibility, string>;

/** Keeps files in Supabase Storage: one public bucket and one private bucket. */
export class SupabaseStorageProvider extends StorageProvider {
  constructor(
    private readonly client: Pick<SupabaseClient, 'storage'>,
    private readonly buckets: Buckets,
  ) {
    super();
  }

  async save(key: string, content: Buffer, contentType: string): Promise<void> {
    const { bucket, path } = this.locate(key);
    const { error } = await bucket.upload(path, content, { contentType });
    if (error) throw AppException.unavailable('storage.errors.unavailable').because(error);
  }

  async read(key: string): Promise<Buffer> {
    const { bucket, path } = this.locate(key);
    const { data, error } = await bucket.download(path);
    if (error) throw AppException.notFound('storage.errors.file_not_found').because(error);
    return Buffer.from(await data.arrayBuffer());
  }

  async delete(key: string): Promise<void> {
    const { bucket, path } = this.locate(key);
    const { error } = await bucket.remove([path]);
    if (error) throw AppException.unavailable('storage.errors.unavailable').because(error);
  }

  async exists(key: string): Promise<boolean> {
    const { bucket, path } = this.locate(key);
    const { data } = await bucket.exists(path);
    return data;
  }

  getPublicUrl(key: string): string {
    const { bucket, path } = this.locate(key);
    return bucket.getPublicUrl(path).data.publicUrl;
  }

  async signUrls(keys: string[], ttlSeconds: number): Promise<string[]> {
    const bucket = this.client.storage.from(this.buckets[Visibility.PRIVATE]);
    const paths = keys.map((key) => this.locate(key).path);
    const { data, error } = await bucket.createSignedUrls(paths, ttlSeconds);
    if (error) throw AppException.unavailable('storage.errors.unavailable').because(error);

    return data.map(({ signedUrl, error: cause }) => {
      if (!signedUrl) {
        throw AppException.notFound('storage.errors.file_not_found').because(cause);
      }
      return signedUrl;
    });
  }

  /** `private/invoices/a.pdf` → the private bucket, at `invoices/a.pdf`. */
  private locate(key: string) {
    const [visibility, ...segments] = key.split('/');
    const bucketName = this.buckets[visibility as Visibility];
    if (!bucketName) throw AppException.notFound('storage.errors.file_not_found');
    return { bucket: this.client.storage.from(bucketName), path: segments.join('/') };
  }
}
