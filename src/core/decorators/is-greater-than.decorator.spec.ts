import { validateDto } from 'test-utils/test-helpers';

import { IsGreaterThan, IsGreaterThanOrEqual } from './is-greater-than.decorator';

class RangeDto {
  start?: number | string;

  @IsGreaterThan('start')
  end?: number | string;
}

class InclusiveRangeDto {
  min?: number;

  @IsGreaterThanOrEqual('min')
  max?: number;
}

describe('IsGreaterThan', () => {
  it.each([
    [1, 2],
    ['09:00', '10:30'],
  ])('accepts %p to %p', (start, end) => {
    expect(validateDto(RangeDto, { start, end }).invalidFields).toEqual([]);
  });

  it.each([
    [5, 5],
    [5, 1],
    ['10:30', '09:00'],
  ])('rejects %p to %p', (start, end) => {
    expect(validateDto(RangeDto, { start, end }).invalidFields).toEqual(['end']);
  });

  it('passes while either side is missing', () => {
    expect(validateDto(RangeDto, { start: 1 }).invalidFields).toEqual([]);
    expect(validateDto(RangeDto, { end: 1 }).invalidFields).toEqual([]);
  });
});

describe('IsGreaterThanOrEqual', () => {
  it('accepts equal values and rejects smaller ones', () => {
    expect(validateDto(InclusiveRangeDto, { min: 5, max: 5 }).invalidFields).toEqual([]);
    expect(validateDto(InclusiveRangeDto, { min: 5, max: 4 }).invalidFields).toEqual(['max']);
  });
});
