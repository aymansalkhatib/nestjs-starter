import { validateDto } from 'test-utils/test-helpers';

import { IntegerField } from './integer-field.decorator';

class Dto {
  @IntegerField({ min: 0, max: 10 })
  quantity: number;
}

describe('IntegerField', () => {
  it.each([
    [0, 0],
    [10, 10],
    ['7', 7],
  ])('reads %p as %p', (input, expected) => {
    expect(validateDto(Dto, { quantity: input })).toEqual({
      dto: { quantity: expected },
      invalidFields: [],
    });
  });

  it.each([-1, 11, 1.5, '', 'abc', true, [5], null, undefined])('rejects %p', (input) => {
    expect(validateDto(Dto, { quantity: input }).invalidFields).toEqual(['quantity']);
  });
});
