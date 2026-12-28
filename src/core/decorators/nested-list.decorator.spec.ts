import { validateDto } from 'test-utils/test-helpers';

import { IntegerField } from './integer-field.decorator';
import { NestedList } from './nested-list.decorator';
import { NestedObject } from './nested-object.decorator';

class PointDto {
  @IntegerField({ min: 0, max: 9 })
  x: number;
}

class ShapeDto {
  @NestedObject(() => PointDto)
  center: PointDto;

  @NestedList(() => PointDto, { max: 2 })
  corners: PointDto[];
}

describe('NestedObject and NestedList', () => {
  const valid = { center: { x: 1 }, corners: [{ x: 2 }] };

  it('reads each object as its DTO', () => {
    const { dto, invalidFields } = validateDto(ShapeDto, valid);

    expect(invalidFields).toEqual([]);
    expect(dto.center).toBeInstanceOf(PointDto);
    expect(dto.corners[0]).toBeInstanceOf(PointDto);
  });

  it.each([undefined, null, 'text', 5, [], { x: 10 }, {}])('rejects %p as an object', (center) => {
    expect(validateDto(ShapeDto, { ...valid, center }).invalidFields).toEqual(['center']);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['an object', { x: 1 }],
    ['an empty list', []],
    ['too many items', [{ x: 1 }, { x: 1 }, { x: 1 }]],
    ['an invalid item', [{ x: 1 }, { x: 10 }]],
    ['a null item', [null]],
    ['a list inside the list', [[{ x: 1 }]]],
    ['text as an item', ['text']],
  ])('rejects %s as a list', (_, corners) => {
    expect(validateDto(ShapeDto, { ...valid, corners }).invalidFields).toEqual(['corners']);
  });
});
