import { INestApplication } from '@nestjs/common';
import sharp from 'sharp';
import request, { Response } from 'supertest';

import { StorageService, Visibility } from 'infrastructure/storage';

import { api, expectData, expectError, signInAdmin } from './support/api';
import { createTestApp } from './support/test-app';

/** Black on the left half and white on the right, so the test can tell how it was turned. */
function photo(options: { orientation?: number } = {}): Promise<Buffer> {
  const width = 1200;
  const pixels = Buffer.alloc(width * 800 * 3, 255);
  for (let i = 0; i < pixels.length; i += 3) {
    if ((i / 3) % width < width / 2) pixels.fill(0, i, i + 3);
  }
  return sharp(pixels, { raw: { width, height: 800, channels: 3 } })
    .withMetadata(options)
    .jpeg()
    .toBuffer();
}

describe('Uploads', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await createTestApp();
    token = await signInAdmin(app);
  });

  afterAll(() => app.close());

  const upload = (content: Buffer, filename = 'photo.jpg', contentType?: string) =>
    api(app, token).post('/admin/me/photo').attach('photo', content, { filename, contentType });

  /** Links are absolute: this follows one on the app under test. */
  const follow = (url: string, headers: Record<string, string> = {}) => {
    const { pathname, search } = new URL(url);
    return request(app.getHttpServer())
      .get(pathname + search)
      .set(headers);
  };

  const uploadedImage = async (response: Response) => {
    const image = await follow(expectData(response).photoUrl);
    expect(image.headers['content-type']).toBe('image/jpeg');
    const { data, info } = await sharp(image.body).raw().toBuffer({ resolveWithObject: true });
    return { data, info, pixel: (index: number) => data[index * info.channels] };
  };

  it('turns a phone photo upright', async () => {
    const { info, pixel } = await uploadedImage(await upload(await photo({ orientation: 6 })));

    expect(info).toMatchObject({ width: 800, height: 1200 });
    expect(pixel(0)).toBeLessThan(20);
    expect(pixel(800 * 1200 - 1)).toBeGreaterThan(235);
  });

  it('puts a transparent image on white', async () => {
    const transparent = await sharp({
      create: { width: 50, height: 50, channels: 4, background: '#00000000' },
    })
      .png()
      .toBuffer();

    const { pixel } = await uploadedImage(await upload(transparent, 'logo.png'));

    expect(pixel(0)).toBeGreaterThan(250);
  });

  it.each(['صورة شخصية.jpg', 'Screenshot 9.41.00\u202fAM.JPG', '../../etc/passwd.jpg'])(
    'accepts the file name %p and keeps it out of the link',
    async (filename) => {
      const { photoUrl } = expectData(await upload(await photo(), filename));

      expect(photoUrl).toMatch(/\/storage\/public\/avatars\/admins\/[0-9a-f-]{36}\.jpeg$/);
    },
  );

  it('looks at the content, not at what the client says it is', async () => {
    const page = Buffer.from('<html><script>alert(1)</script></html>');

    for (const contentType of ['image/png', 'text/plain']) {
      const response = await upload(page, 'photo.png', contentType);
      expectError(response, 422, 'STORAGE_FILE_CONTENT_MISMATCH');
    }
  });

  it('explains what is wrong with a file', async () => {
    const image = await photo();
    const { message } = expectError(
      await upload(image, 'photo.exe'),
      422,
      'STORAGE_FILE_TYPE_NOT_ALLOWED',
    );
    expect(message).toContain('png, jpg, jpeg, webp');

    expectError(await upload(Buffer.alloc(0)), 422, 'STORAGE_FILE_EMPTY');
    expectError(
      await upload(Buffer.concat([image, Buffer.alloc(11 * 1024 * 1024)])),
      422,
      'STORAGE_FILE_TOO_LARGE',
    );
    expectError(await upload(Buffer.alloc(26 * 1024 * 1024)), 413, 'PAYLOAD_TOO_LARGE');
    expectError(
      await api(app, token).post('/admin/me/photo').attach('wrong', image, 'photo.jpg'),
      400,
      'INVALID_REQUEST',
    );
  });

  it('replaces the previous photo', async () => {
    const { photoUrl: previous } = expectData(await upload(await photo()));
    const { photoUrl: current } = expectData(await upload(await photo()));

    const missing = await follow(previous);
    expectError(missing, 404, 'STORAGE_FILE_NOT_FOUND');
    expect(missing.headers['cache-control']).toBe('no-store');
    const found = await follow(current);
    expect(found.statusCode).toBe(200);
    expect(found.headers['cache-control']).toContain('immutable');
  });

  it('refuses a request stuffed with fields, which would fill the memory', async () => {
    const image = await photo();
    const send = (fields: Record<string, string>) =>
      api(app, token).post('/admin/me/photo').field(fields).attach('photo', image, 'photo.jpg');

    const manyFields = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`f${i}`, 'x']));
    expectError(await send(manyFields), 400, 'INVALID_REQUEST');
    expectError(await send({ big: 'x'.repeat(65 * 1024) }), 400, 'INVALID_REQUEST');
  });

  describe('private files', () => {
    const file = { originalname: 'report.pdf', buffer: Buffer.from('%PDF-1.7 private report') };
    let url: string;
    let expiredUrl: string;

    beforeAll(async () => {
      const storage = app.get(StorageService);
      const { key } = await storage.upload(file, {
        visibility: Visibility.PRIVATE,
        folder: 'reports',
        allowedExtensions: ['pdf'],
      });
      ({ url } = await storage.getAccessUrl(key, 60));
      ({ url: expiredUrl } = await storage.getAccessUrl(key, -1));
    });

    it('open with their signed link', async () => {
      const response = await follow(url);

      expect(response.statusCode).toBe(200);
      expect(response.headers).toMatchObject({
        'content-type': 'application/pdf',
        'cache-control': 'private, no-store',
      });
      expect(response.body).toEqual(file.buffer);
    });

    it('answer a range, as video players ask for', async () => {
      const response = await follow(url, { range: 'bytes=0-3' });

      expect(response.statusCode).toBe(206);
      expect(String(response.body)).toBe('%PDF');
    });

    it('stay closed without a valid signature, or after it expires', async () => {
      const change = (name: string, value: string) => {
        const changed = new URL(url);
        changed.searchParams.set(name, value);
        return changed.href;
      };

      for (const link of [
        url.split('?')[0],
        change('signature', 'f'.repeat(64)),
        change('expires', '9999999999'),
        expiredUrl,
        url.replace('/reports/', '/other/'),
      ]) {
        expectError(await follow(link), 403, 'STORAGE_LINK_INVALID');
      }
    });

    it('cannot be reached through the public address', async () => {
      const path = new URL(url).pathname.replace('/private/', '/public/%2e%2e/private/');

      const response = await follow(`http://localhost${path}`);

      expect([403, 404]).toContain(response.statusCode);
    });
  });
});
