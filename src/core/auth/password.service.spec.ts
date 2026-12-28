import { createConfigMock } from 'test-utils/test-helpers';

import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const service = new PasswordService(createConfigMock({ BCRYPT_SALT_ROUNDS: 4 }));

  it('verifies the password it hashed, spaces included', async () => {
    const hash = await service.hash(' s3cret ');

    expect(hash).toMatch(/^\$2[aby]\$04\$/);
    await expect(service.verify(' s3cret ', hash)).resolves.toBe(true);
    await expect(service.verify('s3cret', hash)).resolves.toBe(false);
  });

  it('refuses any password when there is no account, even the decoy', async () => {
    await expect(service.verify('anything', undefined)).resolves.toBe(false);
    await expect(service.verify('decoy', undefined)).resolves.toBe(false);
  });

  it('takes as long for an unknown account as for a wrong password', async () => {
    const slowService = new PasswordService(createConfigMock({ BCRYPT_SALT_ROUNDS: 8 }));
    const hash = await slowService.hash('s3cret');
    await slowService.verify('wrong', undefined); // creates the decoy
    const fastest = async (passwordHash?: string) => {
      const times: number[] = [];
      for (let i = 0; i < 5; i++) {
        const startedAt = performance.now();
        await slowService.verify('wrong', passwordHash);
        times.push(performance.now() - startedAt);
      }
      return Math.min(...times);
    };

    expect(await fastest(undefined)).toBeGreaterThan((await fastest(hash)) / 2);
  });
});
