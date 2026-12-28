import { envBoolean } from './env-boolean';

describe('envBoolean', () => {
  it.each([
    ['true', true],
    ['YES', true],
    ['on', true],
    ['1', true],
    ['false', false],
    ['No', false],
    ['off', false],
    ['0', false],
  ])('reads %p as %p', (input, expected) => {
    expect(envBoolean().parse(input)).toBe(expected);
  });

  it.each(['', 'maybe', 'enabled', undefined])('rejects %p', (input) => {
    expect(envBoolean().safeParse(input).success).toBe(false);
  });

  it('works with a boolean default', () => {
    expect(envBoolean().default(true).parse(undefined)).toBe(true);
  });
});
