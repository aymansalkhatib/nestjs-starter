import { IsDefined, IsString, MaxLength } from 'class-validator';

import { TrimmedString } from 'core/decorators/trimmed-string.decorator';
import { Translator } from 'infrastructure/i18n';

export class AdminLoginDto {
  @TrimmedString({ max: 64 })
  username: string;

  // Only the size is checked: saying more would describe the password rules to a stranger.
  @IsDefined({ message: Translator.trValMsg('common.validation.required') })
  @IsString({ message: Translator.trValMsg('common.validation.string.invalid') })
  @MaxLength(128, { message: Translator.trValMsg('common.validation.string.too_long') })
  password: string;
}
