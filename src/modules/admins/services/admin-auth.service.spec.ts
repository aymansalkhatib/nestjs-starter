import { Role } from 'domain/enums/role.enum';
import { SessionService } from 'modules/sessions/services/session.service';

import { AdminService } from './admin.service';
import { AdminAuthService } from './admin-auth.service';

describe('AdminAuthService', () => {
  const adminService = { findByCredentials: jest.fn(), buildResponseDto: jest.fn() };
  const sessionService = { open: jest.fn() };
  const service = new AdminAuthService(
    adminService as unknown as AdminService,
    sessionService as unknown as SessionService,
  );

  it('opens a session for the right credentials', async () => {
    adminService.findByCredentials.mockResolvedValue({ id: 1 });
    adminService.buildResponseDto.mockResolvedValue({ id: 1, username: 'admin' });
    sessionService.open.mockResolvedValue({ accessToken: 'a', refreshToken: 'r' });

    await expect(service.login({ username: 'admin', password: 'x' })).resolves.toEqual({
      accessToken: 'a',
      refreshToken: 'r',
      user: { id: 1, username: 'admin' },
    });
    expect(sessionService.open).toHaveBeenCalledWith(Role.ADMIN, 1);
  });

  it('says the same thing whether the username or the password is wrong', async () => {
    adminService.findByCredentials.mockResolvedValue(null);

    await expect(service.login({ username: 'x', password: 'y' })).rejects.toMatchObject({
      code: 'ADMIN_INVALID_CREDENTIALS',
    });
  });
});
