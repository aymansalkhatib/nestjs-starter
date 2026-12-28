import { Injectable } from '@nestjs/common';

import { AppException } from 'core/exceptions/app.exception';
import { isReferencedRowError } from 'infrastructure/database';

import { CreateCityDto } from '../dto/create-city.dto';
import { UpdateCityDto } from '../dto/update-city.dto';
import { CityEntity } from '../entities/city.entity';
import { CityRepository } from '../repositories/city.repository';

@Injectable()
export class CityService {
  constructor(private readonly cityRepository: CityRepository) {}

  findAll(): Promise<CityEntity[]> {
    return this.cityRepository.findAll();
  }

  async findByIdOrFail(id: number): Promise<CityEntity> {
    const city = await this.cityRepository.findById(id);
    if (!city) throw AppException.notFound('city.errors.not_found');
    return city;
  }

  /** For modules that store a `cityId`: call it before saving one sent by a client. */
  async assertExists(id: number): Promise<void> {
    if (!(await this.cityRepository.existsById(id))) {
      throw AppException.notFound('city.errors.not_found');
    }
  }

  async create(dto: CreateCityDto): Promise<CityEntity> {
    await this.assertNamesFree(dto);
    return this.cityRepository.create(dto);
  }

  async update(id: number, dto: UpdateCityDto): Promise<CityEntity> {
    await this.assertExists(id);
    await this.assertNamesFree(dto, id);
    await this.cityRepository.update(id, dto);
    return this.findByIdOrFail(id);
  }

  async delete(id: number): Promise<void> {
    await this.assertExists(id);
    try {
      await this.cityRepository.deleteById(id);
    } catch (error) {
      if (isReferencedRowError(error)) {
        throw AppException.conflict('city.errors.cannot_delete_in_use').because(error);
      }
      throw error;
    }
  }

  private async assertNamesFree(
    { nameEn, nameAr }: UpdateCityDto,
    ignoredId?: number,
  ): Promise<void> {
    if (nameEn && (await this.cityRepository.existsByName({ nameEn }, ignoredId))) {
      throw AppException.conflict('city.errors.name_en_taken');
    }
    if (nameAr && (await this.cityRepository.existsByName({ nameAr }, ignoredId))) {
      throw AppException.conflict('city.errors.name_ar_taken');
    }
  }
}
