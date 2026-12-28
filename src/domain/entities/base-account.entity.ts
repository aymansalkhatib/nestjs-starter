import { Column, CreateDateColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/**
 * Identity and audit columns shared by every account that can sign in.
 * Password columns live in BasePasswordAccountEntity, so OTP-only accounts
 * never carry them.
 */
export abstract class BaseAccountEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  /** Deactivating an account revokes access without deleting the row and its history. */
  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
