import { validateDto } from 'test-utils/test-helpers';

import { IsPassword } from './is-password.decorator';

class Dto {
  @IsPassword()
  password: string;
}

describe('IsPassword', () => {
  it('accepts 8 characters to 72 bytes, and keeps the spaces', () => {
    const { dto, invalidFields } = validateDto(Dto, { password: '  spaced  ' });

    expect(dto.password).toBe('  spaced  ');
    expect(invalidFields).toEqual([]);
    expect(validateDto(Dto, { password: 'x'.repeat(72) }).invalidFields).toEqual([]);
  });

  it.each([
    ['too short', 'x'.repeat(7)],
    ['73 bytes', 'x'.repeat(73)],
    ['37 Arabic letters, which take 74 bytes', 'ك'.repeat(37)],
    ['missing', undefined],
  ])('rejects a password that is %s', (_, password) => {
    expect(validateDto(Dto, { password }).invalidFields).toEqual(['password']);
  });
});
