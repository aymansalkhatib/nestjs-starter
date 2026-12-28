import { createHash } from 'node:crypto';
import { DefaultNamingStrategy, NamingStrategyInterface, Table } from 'typeorm';

const POSTGRES_MAX_IDENTIFIER_LENGTH = 63;
const HASH_LENGTH = 8;

/**
 * Derives every database name from the entity, so entities never spell one out
 * and migrations stay readable: `cityId` → `city_id`, and keys become
 * `pk_areas`, `fk_areas_city_id`, `uq_areas_city_id_name_en`, `idx_areas_city_id`.
 */
export class SnakeNamingStrategy extends DefaultNamingStrategy implements NamingStrategyInterface {
  override columnName(
    propertyName: string,
    customName: string | undefined,
    embeddedPrefixes: string[],
  ): string {
    return [...embeddedPrefixes, customName ?? propertyName].map(toSnakeCase).join('_');
  }

  override relationName(propertyName: string): string {
    return toSnakeCase(propertyName);
  }

  override joinColumnName(relationName: string, referencedColumnName: string): string {
    return toSnakeCase(`${relationName}_${referencedColumnName}`);
  }

  override joinTableColumnName(
    tableName: string,
    propertyName: string,
    columnName?: string,
  ): string {
    return toSnakeCase(`${tableName}_${columnName ?? propertyName}`);
  }

  override primaryKeyName(table: Table | string): string {
    return constraintName('pk', table);
  }

  override foreignKeyName(table: Table | string, columnNames: string[]): string {
    return constraintName('fk', table, columnNames);
  }

  override uniqueConstraintName(table: Table | string, columnNames: string[]): string {
    return constraintName('uq', table, columnNames);
  }

  override relationConstraintName(table: Table | string, columnNames: string[]): string {
    return constraintName('uq', table, columnNames);
  }

  override indexName(table: Table | string, columnNames: string[]): string {
    return constraintName('idx', table, columnNames);
  }
}

function constraintName(prefix: string, table: Table | string, columnNames: string[] = []): string {
  const path = typeof table === 'string' ? table : table.name;
  const tableName = path.split('.').at(-1);
  return fitIdentifier([prefix, tableName, ...columnNames].join('_'));
}

// Postgres silently cuts longer names, and the schema diff would then report the
// same change on every run.
function fitIdentifier(name: string): string {
  if (name.length <= POSTGRES_MAX_IDENTIFIER_LENGTH) return name;
  const hash = createHash('sha1').update(name).digest('hex').slice(0, HASH_LENGTH);
  return `${name.slice(0, POSTGRES_MAX_IDENTIFIER_LENGTH - HASH_LENGTH - 1)}_${hash}`;
}

function toSnakeCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}
