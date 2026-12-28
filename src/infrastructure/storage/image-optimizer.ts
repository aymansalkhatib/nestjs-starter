import { Injectable } from '@nestjs/common';
import sharp from 'sharp';

import { AppException } from 'core/exceptions/app.exception';

import { toBytes } from './file-size.util';

const LONGEST_SIDE = 1600;
const TARGET_BYTES = toBytes('150KB');
const START_QUALITY = 80;
const MIN_QUALITY = 50;
const QUALITY_STEP = 10;

// Largest image decoded, in pixels. A small file can expand to gigabytes of memory.
const MAX_INPUT_PIXELS = 100_000_000;

/** Prepares photos for the web: upright, small, and without the GPS position phones embed. */
@Injectable()
export class ImageOptimizer {
  /** Returns a JPEG close to 150KB. */
  async optimize(content: Buffer): Promise<Buffer> {
    try {
      const { data, info } = await sharp(content, { limitInputPixels: MAX_INPUT_PIXELS })
        .autoOrient()
        .resize({
          width: LONGEST_SIDE,
          height: LONGEST_SIDE,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .flatten({ background: 'white' }) // JPEG has no transparency and would show black
        .raw()
        .toBuffer({ resolveWithObject: true });
      const encode = (quality: number, width = info.width) =>
        sharp(data, { raw: info }).resize({ width }).jpeg({ quality, mozjpeg: true }).toBuffer();

      let quality = START_QUALITY;
      let output = await encode(quality);
      while (output.length > TARGET_BYTES && quality > MIN_QUALITY) {
        quality -= QUALITY_STEP;
        output = await encode(quality);
      }
      if (output.length <= TARGET_BYTES) return output;

      const scale = Math.sqrt(TARGET_BYTES / output.length);
      return await encode(MIN_QUALITY, Math.max(1, Math.round(info.width * scale)));
    } catch (error) {
      throw AppException.unprocessable('storage.errors.image_unreadable').because(error);
    }
  }
}
