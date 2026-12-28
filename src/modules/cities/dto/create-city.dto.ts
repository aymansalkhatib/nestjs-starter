import { TrimmedString } from 'core/decorators/trimmed-string.decorator';

export class CreateCityDto {
  @TrimmedString({ max: 128 })
  nameEn: string;

  @TrimmedString({ max: 128 })
  nameAr: string;
}
