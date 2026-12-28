import { validateDto } from 'test-utils/test-helpers';

import { IsUtcIso8601 } from './is-utc-iso8601.decorator';

class Dto {
  @IsUtcIso8601()
  startsAt: Date;
}

describe('IsUtcIso8601', () => {
  it.each(['2026-06-02T10:00:00.000Z', '2026-06-02T10:00:00Z'])('converts %s to a Date', (text) => {
    const { dto, invalidFields } = validateDto(Dto, { startsAt: text });

    expect(dto.startsAt).toEqual(new Date(text));
    expect(invalidFields).toEqual([]);
  });

  it.each([
    '2026-06-02',
    '2026-06-02T10:00:00',
    '2026-06-02T10:00:00+03:00',
    '2026-13-02T10:00:00Z',
    0,
  ])('rejects %p', (value) => {
    expect(validateDto(Dto, { startsAt: value }).invalidFields).toEqual(['startsAt']);
  });
});
