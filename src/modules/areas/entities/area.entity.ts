import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { CityEntity } from 'modules/cities/entities/city.entity';

@Entity('areas')
@Unique(['cityId', 'nameEn'])
@Unique(['cityId', 'nameAr'])
export class AreaEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'int' })
  cityId: number;

  // RESTRICT (not CASCADE): deleting a city must not silently delete its areas.
  @ManyToOne(() => CityEntity, { onDelete: 'RESTRICT' })
  @JoinColumn()
  city?: CityEntity;

  @Column({ type: 'varchar', length: 128 })
  nameEn: string;

  @Column({ type: 'varchar', length: 128 })
  nameAr: string;
}
