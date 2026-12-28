import { QueryDeepPartialEntity, Repository } from 'typeorm';

/**
 * Writes the given columns only. `save(entity)` writes back everything that changed in the
 * database since the entity was loaded, and so undoes the work of a parallel request.
 */
export async function updateById<Entity extends { id: number }>(
  repo: Repository<Entity>,
  id: number,
  changes: QueryDeepPartialEntity<Entity>,
): Promise<void> {
  // An empty PATCH is valid, but TypeORM refuses an update without values.
  const hasChanges = Object.values(changes).some((value) => value !== undefined);
  if (hasChanges) await repo.update(id, changes);
}
