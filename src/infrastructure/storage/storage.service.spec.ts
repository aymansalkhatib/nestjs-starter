import { FileValidator } from './file-validator';
import { StorageProvider } from './storage.provider';
import { StorageService } from './storage.service';
import { Visibility } from './storage.types';

describe('StorageService', () => {
  const provider: jest.Mocked<StorageProvider> = {
    save: jest.fn(),
    read: jest.fn(),
    delete: jest.fn(),
    exists: jest.fn(),
    getPublicUrl: jest.fn((key: string) => `https://cdn/${key}`),
    signUrls: jest.fn((keys: string[], _ttlSeconds: number) =>
      Promise.resolve(keys.map((key) => `signed:${key}`)),
    ),
  };
  const validator = { validate: jest.fn() };
  const optimizer = { optimize: jest.fn() };
  const service = new StorageService(provider, validator as unknown as FileValidator, optimizer);
  const file = { originalname: '../../صورة.png', buffer: Buffer.from('original') };
  const target = { visibility: Visibility.PUBLIC, folder: 'avatars' };

  beforeEach(() => {
    validator.validate.mockResolvedValue('png');
    optimizer.optimize.mockReset().mockResolvedValue(Buffer.from('small'));
    provider.save.mockClear();
  });

  it('saves an optimized image under a key that owes nothing to its name', async () => {
    const stored = await service.upload(file, target);

    expect(stored).toEqual({
      key: expect.stringMatching(/^public\/avatars\/[0-9a-f-]{36}\.jpeg$/),
      mimeType: 'image/jpeg',
      size: 5,
    });
    expect(provider.save).toHaveBeenCalledWith(stored.key, Buffer.from('small'), 'image/jpeg');
    expect(optimizer.optimize).toHaveBeenCalledTimes(1);
  });

  it('keeps the original on request, and any file that is not an image', async () => {
    await expect(service.upload(file, { ...target, optimizeImage: false })).resolves.toMatchObject({
      mimeType: 'image/png',
      size: 8,
    });

    validator.validate.mockResolvedValue('pdf');
    await expect(service.upload(file, target)).resolves.toMatchObject({
      key: expect.stringMatching(/\.pdf$/),
    });
    expect(optimizer.optimize).not.toHaveBeenCalled();
  });

  it('applies the rules of the upload over the defaults', async () => {
    await service.upload(file, { ...target, maxSize: '1MB' });

    expect(validator.validate).toHaveBeenCalledWith(file, {
      allowedExtensions: ['png', 'jpg', 'jpeg', 'webp'],
      maxSize: '1MB',
    });
  });

  it('reports a request without a file', async () => {
    await expect(service.upload(undefined, target)).rejects.toMatchObject({
      code: 'STORAGE_FILE_REQUIRED',
    });
  });

  it('links to public files directly, and signs all private ones in one call', async () => {
    const keys = ['private/a.pdf', 'public/b.png', 'private/c.pdf'];

    const urls = await service.getAccessUrls(keys, 60);

    expect(urls.map(({ url }) => url)).toEqual([
      'signed:private/a.pdf',
      'https://cdn/public/b.png',
      'signed:private/c.pdf',
    ]);
    expect(urls.map(({ expiresAt }) => expiresAt instanceof Date)).toEqual([true, false, true]);
    expect(provider.signUrls).toHaveBeenCalledTimes(1);
  });

  it('forgets a file quietly, but a delete that was asked for reports its failure', async () => {
    provider.delete.mockRejectedValue(new Error('offline'));

    await expect(service.discard('public/a.png')).resolves.toBeUndefined();
    await expect(service.discard(null)).resolves.toBeUndefined();
    await expect(service.delete('public/a.png')).rejects.toThrow('offline');
  });
});
