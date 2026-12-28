import { PhoneNumber } from 'core/decorators/phone-number.decorator';

import { CompleteUserProfileDto } from './complete-user-profile.dto';

export class CreateUserDto extends CompleteUserProfileDto {
  @PhoneNumber()
  phone: string;
}
