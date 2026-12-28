import { INestApplication } from '@nestjs/common';

import { OtpSender } from 'infrastructure/otp-sender';
import { StorageService } from 'infrastructure/storage';
import { OtpRepository } from 'modules/otps/repositories/otp.repository';

import { api, expectData, expectError, OTP_CODE, signInAdmin, signInUser } from './support/api';
import { meetAt } from './support/race';
import { createTestApp } from './support/test-app';

describe('User sign-in with a code', () => {
  const sender = { send: jest.fn().mockResolvedValue(undefined) };
  let app: INestApplication;
  let adminToken: string;

  beforeAll(async () => {
    app = await createTestApp({
      customize: (builder) => builder.overrideProvider(OtpSender).useValue(sender),
    });
    adminToken = await signInAdmin(app);
  });

  beforeEach(() => sender.send.mockClear());

  afterEach(() => jest.restoreAllMocks());

  afterAll(() => app.close());

  const request = (phone: string) => api(app).post('/auth/user/otp/request').send({ phone });
  const verify = (phone: string, code = OTP_CODE) =>
    api(app).post('/auth/user/otp/verify').send({ phone, code });

  it('creates the account on the first sign-in, whatever form the phone is written in', async () => {
    expect(expectData(await request('0936 200 001'))).toEqual({
      message: 'A verification code was sent to your phone.',
      isSent: true,
      expiresAt: expect.stringMatching(/Z$/),
      cooldownSeconds: 60,
    });
    expect(sender.send).toHaveBeenCalledWith('+963936200001', OTP_CODE);

    const session = expectData(await verify('00963936200001'));

    expect(session).toMatchObject({
      requiresProfileCompletion: true,
      user: { role: 'user', phone: '+963936200001', isProfileCompleted: false },
    });
    expectData(await api(app, session.accessToken).get('/user/me'));
  });

  it('accepts mobile numbers of other countries and refuses the rest', async () => {
    expectData(await request('+966501234567'));

    for (const phone of ['+963112345678', '0936', 'phone', 936200001]) {
      expectError(await request(phone as string), 400, 'VALIDATION_FAILED');
    }
  });

  it('sends one code per phone, however many requests arrive together', async () => {
    // All of them pass the checks before the first one saves its code.
    meetAt(app.get(OtpRepository), 'countIssuedSince', 5);

    const responses = await Promise.all(Array.from({ length: 5 }, () => request('+963936200002')));

    const refused = responses.filter(({ statusCode }) => statusCode !== 200);
    expect(sender.send).toHaveBeenCalledTimes(1);
    expect(refused).toHaveLength(4);
    refused.forEach((response) => expectError(response, 429, 'OTP_RESEND_COOLDOWN'));
  });

  it('accepts a code once, even when it is sent several times together', async () => {
    // An account that exists already: creating it twice would hide a code used twice.
    const phone = '+963936200003';
    await signInUser(app, phone);
    expectData(await request(phone));
    meetAt(app.get(OtpRepository), 'takeAttempt', 5);

    const responses = await Promise.all(Array.from({ length: 5 }, () => verify(phone)));

    const statuses = responses.map(({ statusCode }) => statusCode);
    expect(statuses.sort()).toEqual([200, 401, 401, 401, 401]);
  });

  it('checks no more guesses than allowed, even in parallel', async () => {
    const phone = '+963936200004';
    expectData(await request(phone));

    const responses = await Promise.all(
      Array.from({ length: 12 }, (_, index) => verify(phone, String(111111 + index))),
    );

    const codes = responses.map(({ body }) => body.error);
    expect(codes.filter((code) => code === 'OTP_INVALID_CODE')).toHaveLength(5);
    expect(codes.filter((code) => code === 'OTP_TOO_MANY_ATTEMPTS')).toHaveLength(7);
    expectError(await verify(phone), 401, 'OTP_TOO_MANY_ATTEMPTS');
  });

  it('says so when the code could not be delivered, and still accepts it', async () => {
    const phone = '+963936200005';
    sender.send.mockRejectedValueOnce(new Error('provider down'));

    expect(expectData(await request(phone))).toMatchObject({
      isSent: false,
      message: expect.stringContaining('could not send'),
    });
    expectData(await verify(phone));
  });

  it('turns a disabled account away, at sign-in and in open sessions', async () => {
    const phone = '+963936200006';
    const { user, accessToken, refreshToken } = await signInUser(app, phone);
    const setActive = (action: string) =>
      api(app, adminToken).patch(`/admin/users/${user.id}/${action}`);

    expect(expectData(await setActive('deactivate'))).toMatchObject({ isActive: false });

    expectError(await api(app, accessToken).get('/user/me'), 401, 'AUTH_ACCOUNT_DISABLED');
    expectError(
      await api(app).post('/auth/refresh').send({ refreshToken }),
      401,
      'AUTH_INVALID_TOKEN',
    );
    expectData(await request(phone));
    expectError(await verify(phone), 401, 'AUTH_ACCOUNT_DISABLED');

    expect(expectData(await setActive('activate'))).toMatchObject({ isActive: true });
    expectData(await api(app, accessToken).get('/user/me'));
  });

  it('keeps an account disabled when one of its own requests ends later', async () => {
    const { user, accessToken } = await signInUser(app, '+963936200007');
    jest.spyOn(app.get(StorageService), 'upload').mockImplementationOnce(async () => {
      expectData(await api(app, adminToken).patch(`/admin/users/${user.id}/deactivate`));
      return { key: 'public/avatars/users/late.jpeg', mimeType: 'image/jpeg', size: 1 };
    });

    await api(app, accessToken).post('/user/me/photo').attach('photo', Buffer.from('x'), 'a.jpg');

    const saved = expectData(await api(app, adminToken).get(`/admin/users/${user.id}`));
    expect(saved).toMatchObject({ isActive: false, photoUrl: expect.stringContaining('late') });
  });
});

describe('User profile', () => {
  const PROFILE = {
    firstName: 'محمد علي',
    lastName: "O'Connor",
    gender: 'male',
    birthDate: '1995-02-14',
    cityId: 1,
  };
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await createTestApp();
    ({ accessToken: token } = await signInUser(app, '+963936300001'));
  });

  afterAll(() => app.close());

  const complete = (changes: object = {}) =>
    api(app, token)
      .post('/user/me/complete-profile')
      .send({ ...PROFILE, ...changes });

  it.each([
    ['birthDate', '1995'],
    ['birthDate', '1995-02-30'],
    ['birthDate', 631152000000],
    ['birthDate', '2999-01-01'],
    ['firstName', '   '],
    ['firstName', { a: 1 }],
    ['firstName', 'R2-D2'],
    ['gender', 'other'],
    ['cityId', null],
    ['cityId', 'abc'],
  ])('rejects %s = %p', async (field, value) => {
    const { errors } = expectError(await complete({ [field]: value }), 400, 'VALIDATION_FAILED');

    expect(errors).toEqual([{ field, message: expect.any(String) }]);
  });

  it('refuses a city that does not exist', async () => {
    expectError(await complete({ cityId: 999 }), 404, 'CITY_NOT_FOUND');
  });

  it('is completed once, and reads back exactly what was sent', async () => {
    expect(expectData(await complete())).toMatchObject({ ...PROFILE, isProfileCompleted: true });
    expect(expectData(await api(app, token).get('/user/me'))).toMatchObject(PROFILE);

    expectError(await complete(), 409, 'USER_PROFILE_ALREADY_COMPLETED');
  });

  it('changes only the fields sent, and clears only the ones that may be empty', async () => {
    const update = (body: object) => api(app, token).patch('/user/me').send(body);

    expect(expectData(await update({ address: ' Mazzeh ' }))).toMatchObject({
      ...PROFILE,
      address: 'Mazzeh',
    });
    expect(expectData(await update({ address: null }))).toMatchObject({ address: null });
    expectError(await update({ firstName: null }), 400, 'VALIDATION_FAILED');
  });
});
