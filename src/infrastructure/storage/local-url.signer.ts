import { createHmac } from 'node:crypto';

import { isEqualConstantTime } from 'shared/utils/hash.util';

/** Signs the temporary links of private files kept on the local disk. */
export class LocalUrlSigner {
  constructor(private readonly secret: string) {}

  sign(key: string, expiresAtSeconds: number): string {
    return createHmac('sha256', this.secret).update(`${key}|${expiresAtSeconds}`).digest('hex');
  }

  verify(key: string, expiresAtSeconds: number, signature: string): boolean {
    const isExpired = !(expiresAtSeconds * 1000 > Date.now());
    return !isExpired && isEqualConstantTime(this.sign(key, expiresAtSeconds), signature);
  }
}
