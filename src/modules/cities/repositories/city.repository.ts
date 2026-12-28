import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Not, Repository } from 'typeorm';

import { updateById } from 'infrastructure/database';

import { CityEntity } from '../entities/city.entity';

type CityName = Pick<CityEntity, 'nameEn'> | Pick<CityEntity, 'nameAr'>;

@Injectable()
export class CityRepository {
  constructor(
    @InjectRepository(CityEntity)
    private readonly repo: Repository<CityEntity>,
  ) {}

  findAll(): Promise<CityEntity[]> {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  findById(id: number): Promise<CityEntity | null> {
    return this.repo.findOneBy({ id });
  }

  existsById(id: number): Promise<boolean> {
    return this.repo.existsBy({ id });
  }

  /** `ignoredId` is the city being renamed: it may keep its own name. */
  existsByName(name: CityName, ignoredId = 0): Promise<boolean> {
    return this.repo.existsBy({ ...name, id: Not(ignoredId) });
  }

  create(data: DeepPartial<CityEntity>): Promise<CityEntity> {
    return this.repo.save(this.repo.create(data));
  }

  update(id: number, changes: Partial<CityEntity>): Promise<void> {
    return updateById(this.repo, id, changes);
  }

  async deleteById(id: number): Promise<void> {
    await this.repo.delete({ id });
  }
}
