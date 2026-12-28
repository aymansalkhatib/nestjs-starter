import { validateDto } from 'test-utils/test-helpers';

import { BooleanField } from './boolean-field.decorator';

class Dto {
  @BooleanField()
  flag = false;
}

describe('BooleanField', () => {
  it.each([
    [true, true],
    ['true', true],
    ['1', true],
    [false, false],
    ['false', false],
    ['0', false],
  ])('reads %p as %p', (input, expected) => {
    const { dto, invalidFields } = validateDto(Dto, { flag: input });

    expect(dto.flag).toBe(expected);
    expect(invalidFields).toEqual([]);
  });

  it.each(['yes', '', null, 2])('rejects %p', (input) => {
    expect(validateDto(Dto, { flag: input }).invalidFields).toEqual(['flag']);
  });

  it('keeps the default of the field when it is not sent', () => {
    expect(validateDto(Dto, {})).toEqual({ dto: { flag: false }, invalidFields: [] });
  });
});
