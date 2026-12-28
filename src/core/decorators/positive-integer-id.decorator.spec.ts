import { validateDto } from 'test-utils/test-helpers';

import { MAX_ID, PositiveIntegerId } from './positive-integer-id.decorator';

class Dto {
  @PositiveIntegerId()
  cityId: number;
}

describe('PositiveIntegerId', () => {
  it.each([
    [5, 5],
    ['5', 5],
    [MAX_ID, MAX_ID],
  ])('reads %p as %p', (input, expected) => {
    expect(validateDto(Dto, { cityId: input })).toEqual({
      dto: { cityId: expected },
      invalidFields: [],
    });
  });

  it.each([0, -1, 1.5, 'abc', '', true, [5], null, undefined, MAX_ID + 1])(
    'rejects %p',
    (input) => {
      expect(validateDto(Dto, { cityId: input }).invalidFields).toEqual(['cityId']);
    },
  );
});
