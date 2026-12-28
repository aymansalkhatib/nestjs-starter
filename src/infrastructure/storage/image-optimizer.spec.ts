import { randomFillSync } from 'node:crypto';
import sharp from 'sharp';

import { ImageOptimizer } from './image-optimizer';

describe('ImageOptimizer', () => {
  const optimizer = new ImageOptimizer();

  it('brings even a picture that compresses badly close to 150KB', async () => {
    const [width, height] = [2400, 1200];
    const noise = randomFillSync(Buffer.alloc(width * height * 3));
    const input = await sharp(noise, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer();

    const output = await optimizer.optimize(input);

    const { format, width: newWidth, height: newHeight } = await sharp(output).metadata();
    expect(format).toBe('jpeg');
    expect(newWidth / newHeight).toBeCloseTo(2, 1);
    expect(output.length).toBeLessThan(200 * 1024);
  });

  it('never enlarges a small picture, and drops its metadata', async () => {
    const input = await sharp({
      create: { width: 80, height: 60, channels: 3, background: 'red' },
    })
      .withExif({ IFD0: { Copyright: 'someone' } })
      .jpeg()
      .toBuffer();

    const metadata = await sharp(await optimizer.optimize(input)).metadata();

    expect(metadata).toMatchObject({ width: 80, height: 60 });
    expect(metadata.exif).toBeUndefined();
  });

  it('reports a file it cannot read', async () => {
    await expect(optimizer.optimize(Buffer.from('not an image'))).rejects.toMatchObject({
      code: 'STORAGE_IMAGE_UNREADABLE',
    });
  });
});
