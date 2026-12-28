import { Exclude } from 'class-transformer';
import { Column } from 'typeorm';

import { BaseAccountEntity } from './base-account.entity';

/** Base for accounts that sign in with a password. */
export abstract class BasePasswordAccountEntity extends BaseAccountEntity {
  /**
   * Left out of every query that does not ask for it with `addSelect`, and out
   * of every serialized response.
   */
  @Exclude()
  @Column({ type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ type: 'timestamptz', nullable: true })
  passwordChangedAt: Date | null;
}
