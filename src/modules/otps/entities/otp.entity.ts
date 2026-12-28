import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { OtpPurpose } from '../enums/otp-purpose.enum';

@Entity('otps')
// A phone has one live code per purpose: asking for a new one replaces it. The
// database enforces it, so parallel requests cannot send several codes at once.
@Index(['phone', 'purpose'], { unique: true, where: 'consumed_at IS NULL' })
@Index(['phone', 'purpose', 'createdAt'])
export class OtpEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ type: 'varchar', length: 32 })
  phone: string;

  @Column({ type: 'enum', enum: OtpPurpose, enumName: 'otp_purpose_enum' })
  purpose: OtpPurpose;

  @Column({ type: 'varchar', length: 64 })
  codeHash: string;

  /** Wrong guesses. */
  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  /** Set when the code was used, or replaced by a newer one. */
  @Column({ type: 'timestamptz', nullable: true })
  consumedAt: Date | null;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
