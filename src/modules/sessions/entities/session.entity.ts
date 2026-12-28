import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { Role } from 'domain/enums/role.enum';

/**
 * One device where an account of any role is signed in. Signing out deletes the row.
 *
 * The refresh token of the session is `<id>.<secret>`. The client gets it once, and only
 * the hash of the secret is stored. Refreshing replaces the secret in place, so a session
 * can never leave a second token behind.
 */
@Entity('sessions')
@Index(['userId', 'role'])
export class SessionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 16 })
  role: Role;

  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'varchar', length: 64 })
  secretHash: string;

  /** When the secret was last replaced. */
  @Column({ type: 'timestamptz', default: () => 'now()' })
  refreshedAt: Date;

  @Index()
  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
