import { Column, Entity } from 'typeorm';

import { BasePasswordAccountEntity } from 'domain/entities/base-password-account.entity';

@Entity('admins')
export class AdminEntity extends BasePasswordAccountEntity {
  @Column({ type: 'varchar', length: 64, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 100 })
  firstName: string;

  @Column({ type: 'varchar', length: 100 })
  lastName: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 512, nullable: true })
  photoKey: string | null;
}
