import { PositiveIntegerId } from 'core/decorators/positive-integer-id.decorator';
import { TrimmedString } from 'core/decorators/trimmed-string.decorator';

export class CreateAreaDto {
  @PositiveIntegerId()
  cityId: number;

  @TrimmedString({ max: 128 })
  nameEn: string;

  @TrimmedString({ max: 128 })
  nameAr: string;
}
