import { validateDto } from 'test-utils/test-helpers';

import { IsFutureDate } from './is-future-date.decorator';
import { IsPastDate } from './is-past-date.decorator';

class Dto {
  @IsPastDate()
  past: unknown;

  @IsFutureDate()
  future: unknown;
}

describe('IsPastDate and IsFutureDate', () => {
  beforeAll(() => jest.useFakeTimers({ now: new Date('2026-06-15T12:00:00Z') }));
  afterAll(() => jest.useRealTimers());

  const sidesOf = (date: unknown) => {
    const { invalidFields } = validateDto(Dto, { past: date, future: date });
    return ['past', 'future'].filter((side) => !invalidFields.includes(side));
  };

  it.each([new Date('2026-06-15T11:59:59Z'), '2026-06-14'])('takes %p as past', (date) => {
    expect(sidesOf(date)).toEqual(['past']);
  });

  it.each([new Date('2026-06-15T12:00:01Z'), '2026-06-16'])('takes %p as future', (date) => {
    expect(sidesOf(date)).toEqual(['future']);
  });

  it.each(['2026-06-15', new Date('invalid'), 0, null])('takes %p as neither', (date) => {
    expect(sidesOf(date)).toEqual([]);
  });
});
