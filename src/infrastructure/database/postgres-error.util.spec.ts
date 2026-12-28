import { getSqlState, isReferencedRowError } from './postgres-error.util';

describe('getSqlState', () => {
  it('reads the code of a driver error', () => {
    expect(getSqlState(Object.assign(new Error('duplicate'), { code: '23505' }))).toBe('23505');
  });

  it.each([new Error('no code'), { code: 42 }, null, 'text'])(
    'returns undefined for %p',
    (error) => {
      expect(getSqlState(error)).toBeUndefined();
    },
  );
});

describe('isReferencedRowError', () => {
  it('recognizes the code of Postgres 18 and the one of earlier versions', () => {
    expect(isReferencedRowError({ code: '23001' })).toBe(true);
    expect(isReferencedRowError({ code: '23503' })).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isReferencedRowError({ code: '23505' })).toBe(false);
    expect(isReferencedRowError(new Error('offline'))).toBe(false);
  });
});
