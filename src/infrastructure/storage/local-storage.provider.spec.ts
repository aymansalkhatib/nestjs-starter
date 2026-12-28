import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { LocalStorageProvider } from './local-storage.provider';
import { LocalUrlSigner } from './local-url.signer';

describe('LocalStorageProvider', () => {
  const signer = new LocalUrlSigner('secret');
  const key = 'private/reports/a.pdf';
  let root: string;
  let provider: LocalStorageProvider;

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'storage-'));
    provider = new LocalStorageProvider(root, 'https://api.example.com', signer);
  });

  afterAll(() => rm(root, { recursive: true }));

  it('keeps a file until it is deleted, and deleting twice is fine', async () => {
    await provider.save(key, Buffer.from('content'));
    await expect(provider.exists(key)).resolves.toBe(true);
    await expect(provider.read(key)).resolves.toEqual(Buffer.from('content'));

    await provider.delete(key);
    await provider.delete(key);
    await expect(provider.exists(key)).resolves.toBe(false);
    await expect(provider.read(key)).rejects.toMatchObject({ code: 'STORAGE_FILE_NOT_FOUND' });
  });

  it.each(['../outside.txt', 'public/../../outside.txt', '/etc/passwd', ''])(
    'never leaves its folder for the key %p',
    async (outside) => {
      await expect(provider.save(outside, Buffer.from('x'))).rejects.toMatchObject({
        code: 'STORAGE_FILE_NOT_FOUND',
      });
    },
  );

  it('signs links the signer accepts, for that key and until that time', async () => {
    const [link] = await provider.signUrls([key], 60);
    const { origin, pathname, searchParams } = new URL(link);
    const expires = Number(searchParams.get('expires'));
    const signature = searchParams.get('signature')!;

    expect(`${origin}${pathname}`).toBe(`https://api.example.com/storage/${key}`);
    expect(signer.verify(key, expires, signature)).toBe(true);
    expect(signer.verify('private/other.pdf', expires, signature)).toBe(false);
    expect(signer.verify(key, expires + 1, signature)).toBe(false);
    expect(signer.verify(key, 1, signer.sign(key, 1))).toBe(false);
    expect(signer.verify(key, NaN, signer.sign(key, NaN))).toBe(false);
  });
});
