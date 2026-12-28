import { INestApplication } from '@nestjs/common';

import { api, expectData, expectError, signInAdmin } from './support/api';
import { createTestApp } from './support/test-app';

describe('Cities and areas', () => {
  let app: INestApplication;
  let admin: ReturnType<typeof api>;

  beforeAll(async () => {
    app = await createTestApp();
    admin = api(app, await signInAdmin(app));
  });

  afterAll(() => app.close());

  const createCity = async (name: string): Promise<number> =>
    expectData(
      await admin.post('/admin/cities').send({ nameEn: name, nameAr: `مدينة ${name}` }),
      201,
    ).id;
  const createArea = (cityId: number, name: string) =>
    admin.post('/admin/areas').send({ cityId, nameEn: name, nameAr: `منطقة ${name}` });

  it('manages a city from creation to deletion', async () => {
    const id = await createCity('Lifecycle');

    expect(
      expectData(await admin.patch(`/admin/cities/${id}`).send({ nameEn: ' Renamed ' })),
    ).toEqual({ id, nameEn: 'Renamed', nameAr: 'مدينة Lifecycle' });
    expect(expectData(await admin.patch(`/admin/cities/${id}`).send({}))).toMatchObject({
      nameEn: 'Renamed',
    });

    const deleted = await admin.delete(`/admin/cities/${id}`);
    expect(deleted.statusCode).toBe(204);
    expect(deleted.text).toBe('');
    expectError(await api(app).get(`/cities/${id}`), 404, 'CITY_NOT_FOUND');
    expectError(await admin.delete(`/admin/cities/${id}`), 404, 'CITY_NOT_FOUND');
  });

  it('keeps names unique, but lets a city keep its own', async () => {
    const id = await createCity('Unique');

    expectData(await admin.patch(`/admin/cities/${id}`).send({ nameEn: 'Unique' }));
    expectError(
      await admin.patch(`/admin/cities/${id}`).send({ nameEn: 'Damascus' }),
      409,
      'CITY_NAME_EN_TAKEN',
    );
    expectError(
      await admin.patch(`/admin/cities/${id}`).send({ nameAr: 'دمشق' }),
      409,
      'CITY_NAME_AR_TAKEN',
    );
  });

  it('refuses to delete a city that has areas or users, and deletes nothing', async () => {
    const cityId = await createCity('With areas');
    const { id: areaId } = expectData(await createArea(cityId, 'Only area'), 201);

    expectError(await admin.delete(`/admin/cities/${cityId}`), 409, 'CITY_CANNOT_DELETE_IN_USE');
    expectData(await api(app).get(`/areas/${areaId}`));
  });

  it('checks the names of the new city when an area moves', async () => {
    const [from, to] = [await createCity('From'), await createCity('To')];
    const { id } = expectData(await createArea(from, 'Center'), 201);
    expectData(await createArea(to, 'Center'), 201);

    expectError(
      await admin.patch(`/admin/areas/${id}`).send({ cityId: to }),
      409,
      'AREA_NAME_EN_TAKEN',
    );
    expectError(
      await admin.patch(`/admin/areas/${id}`).send({ cityId: 999999 }),
      404,
      'CITY_NOT_FOUND',
    );
  });

  it('lists every city at once, in a fixed order', async () => {
    const cities = expectData(await api(app).get('/cities')) as { id: number }[];

    expect(cities.length).toBeGreaterThanOrEqual(14);
    expect(cities[0]).toEqual({ id: 1, nameEn: 'Damascus', nameAr: 'دمشق' });
  });

  it('pages, filters and searches', async () => {
    const cityId = await createCity('Listing');
    for (const name of ['North', 'South', '100% West']) await createArea(cityId, name);

    const firstPage = await api(app).get(`/areas?cityId=${cityId}&limit=2`);
    expect(expectData(firstPage)).toHaveLength(2);
    expect(firstPage.body.pagination).toMatchObject({ total: 3, totalPages: 2, nextPage: 2 });

    const search = async (text: string) => {
      const query = `/areas?cityId=${cityId}&search=${encodeURIComponent(text)}`;
      const areas = expectData(await api(app).get(query)) as { nameEn: string }[];
      return areas.map(({ nameEn }) => nameEn);
    };
    expect(await search('orth')).toEqual(['North']);
    expect(await search('منطقة south')).toEqual(['South']);
    // The wildcards of LIKE are ordinary characters in a search box.
    expect(await search('%')).toEqual(['100% West']);
    expect(await search('_')).toEqual([]);
  });
});
