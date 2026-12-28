import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';

import { updateById } from 'infrastructure/database';

import { AdminEntity } from '../entities/admin.entity';

@Injectable()
export class AdminRepository {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly repo: Repository<AdminEntity>,
  ) {}

  findById(id: number): Promise<AdminEntity | null> {
    return this.repo.findOneBy({ id });
  }

  /** Reads the password hash too, which every other query leaves out. */
  findWithPassword(
    where: Pick<AdminEntity, 'id'> | Pick<AdminEntity, 'username'>,
  ): Promise<AdminEntity | null> {
    return this.repo
      .createQueryBuilder('admin')
      .addSelect('admin.passwordHash')
      .where(where)
      .getOne();
  }

  /** `ignoredId` is the admin being renamed, who may keep the username. */
  existsByUsername(username: string, ignoredId: number): Promise<boolean> {
    return this.repo.existsBy({ username, id: Not(ignoredId) });
  }

  update(id: number, changes: Partial<AdminEntity>): Promise<void> {
    return updateById(this.repo, id, changes);
  }
}
