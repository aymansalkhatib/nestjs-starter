import { SupabaseClient } from '@supabase/supabase-js';

import { SupabaseStorageProvider } from './supabase-storage.provider';

describe('SupabaseStorageProvider', () => {
  const bucket = {
    upload: jest.fn(),
    download: jest.fn(),
    remove: jest.fn(),
    exists: jest.fn(),
    getPublicUrl: jest.fn(),
    createSignedUrls: jest.fn(),
  };
  const from = jest.fn((_name: string) => bucket);
  const provider = new SupabaseStorageProvider(
    { storage: { from } } as unknown as Pick<SupabaseClient, 'storage'>,
    { public: 'open', private: 'closed' },
  );
  const error = new Error('bucket offline');

  beforeEach(() => jest.clearAllMocks());

  it('sends each key to the bucket of its visibility', async () => {
    bucket.upload.mockResolvedValue({ error: null });
    bucket.getPublicUrl.mockReturnValue({ data: { publicUrl: 'https://cdn/a.png' } });

    await provider.save('private/reports/a.pdf', Buffer.from('x'), 'application/pdf');
    expect(from).toHaveBeenLastCalledWith('closed');
    expect(bucket.upload).toHaveBeenCalledWith('reports/a.pdf', Buffer.from('x'), {
      contentType: 'application/pdf',
    });

    expect(provider.getPublicUrl('public/avatars/a.png')).toBe('https://cdn/a.png');
    expect(from).toHaveBeenLastCalledWith('open');
    expect(() => provider.getPublicUrl('other/a.png')).toThrow('STORAGE_FILE_NOT_FOUND');
  });

  it('reads, checks and deletes a file', async () => {
    bucket.download.mockResolvedValue({ data: new Blob(['content']), error: null });
    bucket.exists.mockResolvedValue({ data: true });
    bucket.remove.mockResolvedValue({ error: null });

    await expect(provider.read('public/a.txt')).resolves.toEqual(Buffer.from('content'));
    await expect(provider.exists('public/a.txt')).resolves.toBe(true);
    await expect(provider.delete('public/a.txt')).resolves.toBeUndefined();
  });

  it('signs several private keys at once, in order', async () => {
    bucket.createSignedUrls.mockResolvedValue({
      data: [{ signedUrl: 'one' }, { signedUrl: 'two' }],
      error: null,
    });

    await expect(provider.signUrls(['private/1.pdf', 'private/2.pdf'], 60)).resolves.toEqual([
      'one',
      'two',
    ]);
    expect(bucket.createSignedUrls).toHaveBeenCalledWith(['1.pdf', '2.pdf'], 60);
  });

  it('tells a missing file from a storage that is down', async () => {
    const [missing, down] = [
      { code: 'STORAGE_FILE_NOT_FOUND' },
      { code: 'STORAGE_UNAVAILABLE', cause: error },
    ];
    for (const method of ['upload', 'remove', 'download'] as const) {
      bucket[method].mockResolvedValue({ data: null, error });
    }
    bucket.createSignedUrls.mockResolvedValueOnce({ data: null, error });

    await expect(provider.save('public/a', Buffer.alloc(1), 'x')).rejects.toMatchObject(down);
    await expect(provider.delete('public/a')).rejects.toMatchObject(down);
    await expect(provider.signUrls(['private/a'], 60)).rejects.toMatchObject(down);
    await expect(provider.read('public/a')).rejects.toMatchObject(missing);

    bucket.createSignedUrls.mockResolvedValueOnce({
      data: [{ signedUrl: null, error: 'Object not found' }],
      error: null,
    });
    await expect(provider.signUrls(['private/a'], 60)).rejects.toMatchObject(missing);
  });
});
