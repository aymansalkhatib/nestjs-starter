/**
 * Where the files live. Extend it to add a backend (S3, R2, Azure) and bind it in
 * storage.module.ts. A key starts with its visibility: `public/avatars/<uuid>.jpeg`.
 */
export abstract class StorageProvider {
  abstract save(key: string, content: Buffer, mimeType: string): Promise<void>;
  abstract read(key: string): Promise<Buffer>;
  /** Succeeds when the file is already gone. */
  abstract delete(key: string): Promise<void>;
  abstract exists(key: string): Promise<boolean>;
  abstract getPublicUrl(key: string): string;
  /** Temporary URLs, in the order of the keys. */
  abstract signUrls(keys: string[], ttlSeconds: number): Promise<string[]>;
}
