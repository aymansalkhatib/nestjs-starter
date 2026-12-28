import { validateDto } from 'test-utils/test-helpers';

import { PhoneNumber } from './phone-number.decorator';

class Dto {
  @PhoneNumber()
  phone: string;
}

describe('PhoneNumber', () => {
  const originalRegion = process.env.PHONE_DEFAULT_REGION;

  afterEach(() => {
    process.env.PHONE_DEFAULT_REGION = originalRegion;
  });

  it.each([
    ['SY', '0936000001', '+963936000001'],
    ['SY', '00963936000001', '+963936000001'],
    ['SY', '+963 936 000 001', '+963936000001'],
    ['SA', '0501234567', '+966501234567'],
    ['SA', '+963936000001', '+963936000001'],
  ])('in %s, reads %s as %s', (region, input, expected) => {
    process.env.PHONE_DEFAULT_REGION = region;

    expect(validateDto(Dto, { phone: input })).toEqual({
      dto: { phone: expected },
      invalidFields: [],
    });
  });

  it.each(['+963112345678', '0936', '12', 'phone', '', 936000001, null])('rejects %p', (phone) => {
    process.env.PHONE_DEFAULT_REGION = 'SY';

    expect(validateDto(Dto, { phone }).invalidFields).toEqual(['phone']);
  });
});
