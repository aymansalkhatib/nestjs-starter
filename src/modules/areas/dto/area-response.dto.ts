import { AreaEntity } from '../entities/area.entity';

export class AreaResponseDto {
  id: number;
  cityId: number;
  nameEn: string;
  nameAr: string;

  static fromEntity({ id, cityId, nameEn, nameAr }: AreaEntity): AreaResponseDto {
    return { id, cityId, nameEn, nameAr };
  }
}
