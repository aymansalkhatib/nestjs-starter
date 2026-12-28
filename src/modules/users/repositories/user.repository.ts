import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';

import { paginate } from 'core/pagination/paginate.util';
import { PaginatedResponse } from 'core/pagination/paginated-response.interface';
import { updateById } from 'infrastructure/database';
import { containsPattern } from 'shared/utils/like-pattern.util';

import { ListUsersQueryDto } from '../dto/list-users-query.dto';
import { UserEntity } from '../entities/user.entity';

// The same expression as the index idx_users_search_trgm. Change one without the other
// and every search reads the whole table.
const SEARCH_TEXT = `(COALESCE(user.firstName, '') || ' ' || COALESCE(user.lastName, '') || ' ' || user.phone)`;

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly repo: Repository<UserEntity>,
  ) {}

  findPage(query: ListUsersQueryDto): Promise<PaginatedResponse<UserEntity>> {
    const { search, isActive, isProfileCompleted } = query;
    const users = this.repo.createQueryBuilder('user').orderBy('user.id', 'DESC');

    if (search) {
      users.andWhere(`${SEARCH_TEXT} ILIKE :pattern`, { pattern: containsPattern(search) });
    }
    if (isActive !== undefined) {
      users.andWhere('user.isActive = :isActive', { isActive });
    }
    if (isProfileCompleted !== undefined) {
      users.andWhere('user.isProfileCompleted = :isProfileCompleted', { isProfileCompleted });
    }
    return paginate(users, query);
  }

  findById(id: number): Promise<UserEntity | null> {
    return this.repo.findOneBy({ id });
  }

  findByPhone(phone: string): Promise<UserEntity | null> {
    return this.repo.findOneBy({ phone });
  }

  existsByPhone(phone: string): Promise<boolean> {
    return this.repo.existsBy({ phone });
  }

  create(data: DeepPartial<UserEntity>): Promise<UserEntity> {
    return this.repo.save(this.repo.create(data));
  }

  update(id: number, changes: Partial<UserEntity>): Promise<void> {
    return updateById(this.repo, id, changes);
  }
}
