import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseAccountEntity } from 'domain/entities/base-account.entity';
import { CityEntity } from 'modules/cities/entities/city.entity';

import { Gender } from '../enums/gender.enum';

@Entity('users')
// Trigram index behind the admin search, written by hand in the Init migration.
@Index('idx_users_search_trgm', { synchronize: false })
export class UserEntity extends BaseAccountEntity {
  @Column({ type: 'varchar', length: 32, unique: true })
  phone: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  firstName: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  lastName: string | null;

  @Column({ type: 'enum', enum: Gender, enumName: 'gender_enum', nullable: true })
  gender: Gender | null;

  /** Calendar date, `YYYY-MM-DD`: a birthday has no time zone. */
  @Column({ type: 'date', nullable: true })
  birthDate: string | null;

  @Index()
  @Column({ type: 'int', nullable: true })
  cityId: number | null;

  @ManyToOne(() => CityEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn()
  city?: CityEntity | null;

  @Column({ type: 'varchar', length: 512, nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 512, nullable: true })
  photoKey: string | null;

  @Index()
  @Column({ type: 'boolean', default: false })
  isProfileCompleted: boolean;
}
