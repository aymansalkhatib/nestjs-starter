import { IsOptional, IsString } from 'class-validator';

import { IsName } from 'core/decorators/is-name.decorator';
import { IsPassword } from 'core/decorators/is-password.decorator';
import { PhoneNumber } from 'core/decorators/phone-number.decorator';
import { SkipIfUndefined } from 'core/decorators/skip-if-undefined.decorator';
import { TrimmedString } from 'core/decorators/trimmed-string.decorator';
import { Translator } from 'infrastructure/i18n';

export class UpdateAdminMeDto {
  @SkipIfUndefined()
  @TrimmedString({ max: 100 })
  @IsName()
  firstName?: string;

  @SkipIfUndefined()
  @TrimmedString({ max: 100 })
  @IsName()
  lastName?: string;

  @IsOptional()
  @PhoneNumber()
  phone?: string | null;

  @SkipIfUndefined()
  @TrimmedString({ min: 3, max: 64 })
  username?: string;

  @SkipIfUndefined()
  @IsPassword()
  password?: string;

  /** Needed to change the username or the password. The service checks it. */
  @IsOptional()
  @IsString({ message: Translator.trValMsg('common.validation.string.invalid') })
  currentPassword?: string;
}
