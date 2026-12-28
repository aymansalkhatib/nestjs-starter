import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

import { PaginatedResponse, PaginationMeta } from './paginated-response.interface';
import { PaginationQueryDto } from './pagination-query.dto';

/** Runs the query for one page. The query must have an `orderBy`, or pages can overlap. */
export async function paginate<Entity extends ObjectLiteral>(
  query: SelectQueryBuilder<Entity>,
  { page, limit }: PaginationQueryDto,
): Promise<PaginatedResponse<Entity>> {
  const [data, total] = await query
    .skip((page - 1) * limit)
    .take(limit)
    .getManyAndCount();
  return { data, pagination: buildMeta(total, page, limit) };
}

/** Maps the rows of a page to response DTOs. `map` may be async: rows are mapped in parallel. */
export async function mapPage<Source, Target>(
  { data, pagination }: PaginatedResponse<Source>,
  map: (row: Source) => Target | Promise<Target>,
): Promise<PaginatedResponse<Target>> {
  return { data: await Promise.all(data.map((row) => map(row))), pagination };
}

function buildMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = Math.ceil(total / limit);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;
  return {
    total,
    page,
    limit,
    totalPages,
    nextPage: hasNextPage ? page + 1 : null,
    prevPage: hasPrevPage ? page - 1 : null,
    hasNextPage,
    hasPrevPage,
  };
}
