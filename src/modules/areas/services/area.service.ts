import { Injectable } from '@nestjs/common';

import { AppException } from 'core/exceptions/app.exception';
import { PaginatedResponse } from 'core/pagination/paginated-response.interface';
import { CityService } from 'modules/cities/services/city.service';

import { CreateAreaDto } from '../dto/create-area.dto';
import { ListAreasQueryDto } from '../dto/list-areas-query.dto';
import { UpdateAreaDto } from '../dto/update-area.dto';
import { AreaEntity } from '../entities/area.entity';
import { AreaRepository } from '../repositories/area.repository';

@Injectable()
export class AreaService {
  constructor(
    private readonly areaRepository: AreaRepository,
    private readonly cityService: CityService,
  ) {}

  findPage(query: ListAreasQueryDto): Promise<PaginatedResponse<AreaEntity>> {
    return this.areaRepository.findPage(query);
  }

  async findByIdOrFail(id: number): Promise<AreaEntity> {
    const area = await this.areaRepository.findById(id);
    if (!area) throw AppException.notFound('area.errors.not_found');
    return area;
  }

  async create(dto: CreateAreaDto): Promise<AreaEntity> {
    await this.cityService.assertExists(dto.cityId);
    await this.assertNamesFree(dto);
    return this.areaRepository.create(dto);
  }

  async update(id: number, dto: UpdateAreaDto): Promise<AreaEntity> {
    const area = await this.findByIdOrFail(id);
    if (dto.cityId) await this.cityService.assertExists(dto.cityId);

    // Checked with the final values: moving an area can clash with a name in the new city.
    const { cityId = area.cityId, nameEn = area.nameEn, nameAr = area.nameAr } = dto;
    await this.assertNamesFree({ cityId, nameEn, nameAr }, id);
    await this.areaRepository.update(id, dto);
    return this.findByIdOrFail(id);
  }

  async delete(id: number): Promise<void> {
    await this.findByIdOrFail(id);
    await this.areaRepository.deleteById(id);
  }

  private async assertNamesFree(
    { cityId, nameEn, nameAr }: CreateAreaDto,
    ignoredId?: number,
  ): Promise<void> {
    if (await this.areaRepository.existsByName(cityId, { nameEn }, ignoredId)) {
      throw AppException.conflict('area.errors.name_en_taken');
    }
    if (await this.areaRepository.existsByName(cityId, { nameAr }, ignoredId)) {
      throw AppException.conflict('area.errors.name_ar_taken');
    }
  }
}
