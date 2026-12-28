import { toBytes } from './file-size.util';

describe('toBytes', () => {
  it.each([
    ['500KB', 512_000],
    ['10MB', 10_485_760],
    ['1.5MB', 1_572_864],
  ] as const)('reads %s as %i bytes', (size, bytes) => {
    expect(toBytes(size)).toBe(bytes);
  });
});
