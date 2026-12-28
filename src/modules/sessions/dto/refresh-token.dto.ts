import { TrimmedString } from 'core/decorators/trimmed-string.decorator';

export class RefreshTokenDto {
  @TrimmedString({ max: 256 })
  refreshToken: string;
}
