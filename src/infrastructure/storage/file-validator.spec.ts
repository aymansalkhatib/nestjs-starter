import sharp from 'sharp';

import { FileValidator } from './file-validator';
import { FileRules } from './storage.types';

describe('FileValidator', () => {
  const validator = new FileValidator();
  const rules: FileRules = { allowedExtensions: ['png', 'jpg', 'pdf', 'txt'], maxSize: '10KB' };
  const PDF = Buffer.from('%PDF-1.7 report');
  let png: Buffer;

  beforeAll(async () => {
    png = await sharp({ create: { width: 60, height: 40, channels: 3, background: 'red' } })
      .png()
      .toBuffer();
  });

  const validate = (originalname: string, buffer: Buffer, extra: Partial<FileRules> = {}) =>
    validator.validate({ originalname, buffer }, { ...rules, ...extra });

  it('returns the extension of an accepted file, whatever its case', async () => {
    await expect(validate('صورة.PNG', png)).resolves.toBe('png');
    await expect(validate('a.b.pdf', PDF)).resolves.toBe('pdf');
    await expect(validate('note.txt', Buffer.from('مرحبا'))).resolves.toBe('txt');
  });

  it.each(['photo.exe', 'photo', '.png', 'png'])('refuses the type of %p', async (name) => {
    await expect(validate(name, png)).rejects.toMatchObject({
      code: 'STORAGE_FILE_TYPE_NOT_ALLOWED',
      args: { allowed: 'png, jpg, pdf, txt' },
    });
  });

  it('refuses an empty file and one over the limit', async () => {
    await expect(validate('a.txt', Buffer.alloc(0))).rejects.toMatchObject({
      code: 'STORAGE_FILE_EMPTY',
    });
    await expect(validate('a.txt', Buffer.alloc(10_241, 'a'))).rejects.toMatchObject({
      code: 'STORAGE_FILE_TOO_LARGE',
      args: { max: '10KB' },
    });
  });

  it('refuses content that does not match the extension', async () => {
    const mismatch = { code: 'STORAGE_FILE_CONTENT_MISMATCH' };

    await expect(validate('photo.jpg', png)).rejects.toMatchObject(mismatch);
    await expect(validate('photo.png', Buffer.from('<html>'))).rejects.toMatchObject(mismatch);
    await expect(validate('note.txt', png)).rejects.toMatchObject(mismatch);
  });

  it.each([
    [{ minWidth: 61 }, 'STORAGE_IMAGE_TOO_SMALL'],
    [{ minHeight: 41 }, 'STORAGE_IMAGE_TOO_SMALL'],
    [{ maxWidth: 59 }, 'STORAGE_IMAGE_TOO_LARGE'],
    [{ maxHeight: 39 }, 'STORAGE_IMAGE_TOO_LARGE'],
  ])('refuses a 60×40 image with %p', async (dimensions, code) => {
    await expect(validate('a.png', png, { dimensions })).rejects.toMatchObject({ code });
  });

  it('accepts dimensions within the limits, and reports an image it cannot read', async () => {
    const dimensions = { minWidth: 60, maxWidth: 60, minHeight: 40, maxHeight: 40 };
    await expect(validate('a.png', png, { dimensions })).resolves.toBe('png');

    await expect(validate('a.png', png.subarray(0, 20), { dimensions })).rejects.toMatchObject({
      code: 'STORAGE_IMAGE_UNREADABLE',
    });
  });
});
