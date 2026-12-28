import { IsOptional } from 'class-validator';

import { validateDto } from 'test-utils/test-helpers';

import { TrimmedString } from './trimmed-string.decorator';

class Dto {
  @TrimmedString({ min: 2, max: 5 })
  code: string;
}

class OptionalDto {
  @IsOptional()
  @TrimmedString({ max: 5 })
  note?: string | null;
}

describe('TrimmedString', () => {
  it('trims before checking the length', () => {
    expect(validateDto(Dto, { code: '  abcde ' })).toEqual({
      dto: { code: 'abcde' },
      invalidFields: [],
    });
  });

  it.each(['a', 'abcdef', '   ', '', null, undefined, 42, { a: 1 }])('rejects %p', (code) => {
    expect(validateDto(Dto, { code }).invalidFields).toEqual(['code']);
  });

  it('reads blank text in an optional field as null', () => {
    expect(validateDto(OptionalDto, { note: '  ' })).toEqual({
      dto: { note: null },
      invalidFields: [],
    });
  });
});
