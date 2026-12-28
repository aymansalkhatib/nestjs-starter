import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';

import { Role } from 'domain/enums/role.enum';

import { SessionEntity } from '../entities/session.entity';

export type SessionSecret = Pick<SessionEntity, 'secretHash' | 'expiresAt'>;

@Injectable()
export class SessionRepository {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly repo: Repository<SessionEntity>,
  ) {}

  create(session: Pick<SessionEntity, 'role' | 'userId'> & SessionSecret): Promise<SessionEntity> {
    return this.repo.save(this.repo.create(session));
  }

  findById(id: string): Promise<SessionEntity | null> {
    return this.repo.findOneBy({ id });
  }

  /**
   * Returns false, and changes nothing, when a parallel request has just replaced the same
   * secret or closed the session.
   */
  async replaceSecret(id: string, currentHash: string, next: SessionSecret): Promise<boolean> {
    const { affected } = await this.repo.update(
      { id, secretHash: currentHash },
      { ...next, refreshedAt: new Date() },
    );
    return affected === 1;
  }

  async deleteById(id: string): Promise<void> {
    await this.repo.delete({ id });
  }

  async deleteByAccount(role: Role, userId: number): Promise<void> {
    await this.repo.delete({ role, userId });
  }

  async deleteExpired(): Promise<void> {
    await this.repo.delete({ expiresAt: LessThan(new Date()) });
  }
}
