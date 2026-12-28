import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Not, Repository } from 'typeorm';

import { paginate } from 'core/pagination/paginate.util';
import { PaginatedResponse } from 'core/pagination/paginated-response.interface';
import { updateById } from 'infrastructure/database';
import { containsPattern } from 'shared/utils/like-pattern.util';

import { ListAreasQueryDto } from '../dto/list-areas-query.dto';
import { AreaEntity } from '../entities/area.entity';

type AreaName = Pick<AreaEntity, 'nameEn'> | Pick<AreaEntity, 'nameAr'>;

@Injectable()
export class AreaRepository {
  constructor(
    @InjectRepository(AreaEntity)
    private readonly repo: Repository<AreaEntity>,
  ) {}

  findPage(query: ListAreasQueryDto): Promise<PaginatedResponse<AreaEntity>> {
    const areas = this.repo.createQueryBuilder('area').orderBy('area.id', 'ASC');

    if (query.cityId) {
      areas.andWhere('area.cityId = :cityId', { cityId: query.cityId });
    }
    if (query.search) {
      areas.andWhere('(area.nameEn ILIKE :pattern OR area.nameAr ILIKE :pattern)', {
        pattern: containsPattern(query.search),
      });
    }
    return paginate(areas, query);
  }

  findById(id: number): Promise<AreaEntity | null> {
    return this.repo.findOneBy({ id });
  }

  /** `ignoredId` is the area being changed: it may keep its own name. */
  existsByName(cityId: number, name: AreaName, ignoredId = 0): Promise<boolean> {
    return this.repo.existsBy({ cityId, ...name, id: Not(ignoredId) });
  }

  create(data: DeepPartial<AreaEntity>): Promise<AreaEntity> {
    return this.repo.save(this.repo.create(data));
  }

  update(id: number, changes: Partial<AreaEntity>): Promise<void> {
    return updateById(this.repo, id, changes);
  }

  async deleteById(id: number): Promise<void> {
    await this.repo.delete({ id });
  }
}
