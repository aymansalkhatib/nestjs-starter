import { Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';

import { AppConfigService } from 'infrastructure/config';

@Injectable()
export class PasswordService {
  private decoyHash?: Promise<string>;

  constructor(private readonly config: AppConfigService) {}

  hash(plainPassword: string): Promise<string> {
    return hash(plainPassword, this.config.get('BCRYPT_SALT_ROUNDS'));
  }

  /**
   * Pass undefined when the account does not exist. The check then takes as long as
   * a real one, so response times do not reveal which usernames are registered.
   */
  async verify(plainPassword: string, passwordHash: string | undefined): Promise<boolean> {
    if (passwordHash !== undefined) return compare(plainPassword, passwordHash);

    await compare(plainPassword, await (this.decoyHash ??= this.hash('decoy')));
    return false;
  }
}
