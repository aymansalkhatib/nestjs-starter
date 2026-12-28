import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('cities')
export class CityEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 128, unique: true })
  nameEn: string;

  @Column({ type: 'varchar', length: 128, unique: true })
  nameAr: string;
}
