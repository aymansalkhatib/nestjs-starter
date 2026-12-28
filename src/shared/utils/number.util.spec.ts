import { parseIntegerText } from './number.util';

describe('parseIntegerText', () => {
  it.each([
    ['5', 5],
    ['-12', -12],
    ['007', 7],
  ])('reads %p as %p', (text, expected) => {
    expect(parseIntegerText(text)).toBe(expected);
  });

  it.each(['', ' ', '1.5', '1e3', '0x10', 'abc', true, null, undefined, [5], 7])(
    'returns %p as it is',
    (value) => {
      expect(parseIntegerText(value)).toBe(value);
    },
  );
});
