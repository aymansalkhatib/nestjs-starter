import { PhoneNumber } from 'core/decorators/phone-number.decorator';
import { TrimmedString } from 'core/decorators/trimmed-string.decorator';

export class OtpVerifyDto {
  @PhoneNumber()
  phone: string;

  @TrimmedString({ max: 10 })
  code: string;
}
