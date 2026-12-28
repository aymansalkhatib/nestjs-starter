import { PhoneNumber } from 'core/decorators/phone-number.decorator';

export class OtpRequestDto {
  @PhoneNumber()
  phone: string;
}
