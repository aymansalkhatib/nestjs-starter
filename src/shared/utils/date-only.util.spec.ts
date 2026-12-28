import { isDateOnly, todayUtcDate } from './date-only.util';

describe('todayUtcDate', () => {
  it('returns the current UTC calendar date', () => {
    jest.useFakeTimers({ now: new Date('2026-03-01T23:30:00Z') });

    expect(todayUtcDate()).toBe('2026-03-01');

    jest.useRealTimers();
  });
});

describe('isDateOnly', () => {
  it.each(['1995-02-14', '2024-02-29'])('accepts the calendar date %s', (value) => {
    expect(isDateOnly(value)).toBe(true);
  });

  it.each([
    '2023-02-29',
    '2023-13-01',
    '2023-00-10',
    '1995-2-4',
    '1995-02-14T00:00:00Z',
    '1995',
    '',
  ])('rejects %p', (value) => {
    expect(isDateOnly(value)).toBe(false);
  });

  it('rejects anything that is not a string', () => {
    expect(isDateOnly(new Date())).toBe(false);
    expect(isDateOnly(631152000000)).toBe(false);
  });
});
