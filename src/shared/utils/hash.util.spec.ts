import { isEqualConstantTime, sha256 } from './hash.util';

describe('sha256', () => {
  it('returns the known hex digest of a fixed input', () => {
    expect(sha256('hello')).toBe(
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
    );
  });
});

describe('isEqualConstantTime', () => {
  it('accepts identical strings', () => {
    expect(isEqualConstantTime('secret', 'secret')).toBe(true);
  });

  it('rejects different strings, including ones of another length', () => {
    expect(isEqualConstantTime('secret', 'secreT')).toBe(false);
    expect(isEqualConstantTime('secret', 'secret-longer')).toBe(false);
    expect(isEqualConstantTime('secret', '')).toBe(false);
  });
});
