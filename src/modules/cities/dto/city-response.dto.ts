import { CityEntity } from '../entities/city.entity';

export class CityResponseDto {
  id: number;
  nameEn: string;
  nameAr: string;

  static fromEntity({ id, nameEn, nameAr }: CityEntity): CityResponseDto {
    return { id, nameEn, nameAr };
  }
}
