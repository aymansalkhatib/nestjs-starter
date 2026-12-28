import { INestApplication } from '@nestjs/common';

import { api, expectData, expectError, signInAdmin, signInUser } from './support/api';
import { createTestApp } from './support/test-app';

describe('Users, for an admin', () => {
  let app: INestApplication;
  let admin: ReturnType<typeof api>;

  const USER = {
    phone: '+963936400001',
    firstName: 'Sami',
    lastName: 'Haddad',
    gender: 'male',
    birthDate: '1990-05-10',
    cityId: 1,
  };

  beforeAll(async () => {
    app = await createTestApp();
    admin = api(app, await signInAdmin(app));
    expectData(await admin.post('/admin/users').send(USER), 201);
    await signInUser(app, '+963936400002');
  });

  afterAll(() => app.close());

  it('creates a user with a complete profile, once per phone', async () => {
    expectError(await admin.post('/admin/users').send(USER), 409, 'USER_PHONE_TAKEN');
  });

  it('searches by name, full name and phone, and filters', async () => {
    const phonesFor = async (query: string) => {
      const users = expectData(await admin.get(`/admin/users?${query}`)) as { phone: string }[];
      return users.map(({ phone }) => phone);
    };

    expect(await phonesFor('search=sami')).toEqual([USER.phone]);
    expect(await phonesFor('search=mi%20had')).toEqual([USER.phone]);
    expect(await phonesFor('search=36400002')).toEqual(['+963936400002']);
    expect(await phonesFor('search=400&isProfileCompleted=false')).toEqual(['+963936400002']);
    expect(await phonesFor('search=400&isProfileCompleted=true')).toEqual([USER.phone]);
    expect(await phonesFor('search=400&isActive=false')).toEqual([]);
  });
});
