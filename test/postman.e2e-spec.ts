import { readFileSync } from 'node:fs';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { Router } from 'express';

import { createTestApp } from './support/test-app';

interface Folder {
  item?: Folder[];
  request?: { method: string; url: { path: string[] } };
}

/** `:cityId` and `:id` are the same place in a path. */
const normalize = (method: string, path: string) =>
  `${method.toUpperCase()} ${path.replace(/:\w+/g, ':id')}`;

function readCollection({ item = [], request }: Folder): string[] {
  const own = request ? [normalize(request.method, `/${request.url.path.join('/')}`)] : [];
  return [...own, ...item.flatMap(readCollection)];
}

describe('Postman collection', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  it('has every endpoint of the API, and no other', () => {
    const { router } = app.getHttpAdapter().getInstance() as { router: Router };
    const routes = router.stack
      .flatMap(({ route }) => (route ? [route] : []))
      .filter(({ path }) => path.startsWith('/api/v1/'))
      .flatMap(({ path, stack }) => stack.map(({ method }) => normalize(method, path)));

    // Guards the comparison below against reading no route at all.
    expect(routes).toContain('POST /api/v1/auth/admin/login');

    const collection = JSON.parse(
      readFileSync('postman/nestjs-starter.postman_collection.json', 'utf8'),
    ) as Folder;

    expect([...new Set(readCollection(collection))].sort()).toEqual([...new Set(routes)].sort());
  });
});
