import { containsPattern } from './like-pattern.util';

describe('containsPattern', () => {
  it('matches the term anywhere', () => {
    expect(containsPattern('ali')).toBe('%ali%');
  });

  it('escapes the characters LIKE gives a meaning to', () => {
    expect(containsPattern('50%_a\\b')).toBe('%50\\%\\_a\\\\b%');
  });
});
