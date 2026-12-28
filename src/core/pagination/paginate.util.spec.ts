import { SelectQueryBuilder } from 'typeorm';

import { mapPage, paginate } from './paginate.util';

describe('paginate', () => {
  const run = async (total: number, page: number, limit: number) => {
    const query = {
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([['row'], total]),
    };
    const result = await paginate(query as unknown as SelectQueryBuilder<object>, { page, limit });
    return { query, result };
  };

  it('reads one page and describes its place among the others', async () => {
    const { query, result } = await run(25, 2, 10);

    expect(query.skip).toHaveBeenCalledWith(10);
    expect(query.take).toHaveBeenCalledWith(10);
    expect(result).toEqual({
      data: ['row'],
      pagination: {
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3,
        nextPage: 3,
        prevPage: 1,
        hasNextPage: true,
        hasPrevPage: true,
      },
    });
  });

  it.each([
    ['the only page', 5, 1, 10, { totalPages: 1, nextPage: null, prevPage: null }],
    ['an exact last page', 20, 2, 10, { totalPages: 2, nextPage: null, prevPage: 1 }],
    ['no rows', 0, 1, 10, { totalPages: 0, nextPage: null, prevPage: null }],
  ])('handles %s', async (_, total, page, limit, expected) => {
    const { result } = await run(total, page, limit);

    expect(result.pagination).toMatchObject(expected);
  });
});

describe('mapPage', () => {
  const pagination = { total: 2 } as never;

  it('maps the rows in order, async or not, and keeps the pagination', async () => {
    await expect(mapPage({ data: [1, 2], pagination }, (n) => n * 10)).resolves.toEqual({
      data: [10, 20],
      pagination,
    });
    await expect(
      mapPage({ data: [1, 2], pagination }, (n) => Promise.resolve(String(n))),
    ).resolves.toEqual({ data: ['1', '2'], pagination });
  });
});
