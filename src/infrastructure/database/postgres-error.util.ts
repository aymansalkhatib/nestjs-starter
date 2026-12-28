/** SQLSTATE codes the app reacts to. https://www.postgresql.org/docs/current/errcodes-appendix.html */
export const SqlState = {
  CHARACTER_NOT_IN_REPERTOIRE: '22021',
  CHECK_VIOLATION: '23514',
  FOREIGN_KEY_VIOLATION: '23503',
  INVALID_CATALOG_NAME: '3D000',
  INVALID_TEXT_REPRESENTATION: '22P02',
  NOT_NULL_VIOLATION: '23502',
  NUMERIC_VALUE_OUT_OF_RANGE: '22003',
  RESTRICT_VIOLATION: '23001',
  STRING_DATA_RIGHT_TRUNCATION: '22001',
  UNIQUE_VIOLATION: '23505',
  UNTRANSLATABLE_CHARACTER: '22P05',
} as const;

/** The SQLSTATE of an error raised by Postgres, wrapped by TypeORM or not. */
export function getSqlState(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
  return typeof error.code === 'string' ? error.code : undefined;
}

/**
 * True when a row cannot be deleted because another one points at it. Postgres 18
 * reports `ON DELETE RESTRICT` as 23001; earlier versions use 23503.
 */
export function isReferencedRowError(error: unknown): boolean {
  const state = getSqlState(error);
  return state === SqlState.RESTRICT_VIOLATION || state === SqlState.FOREIGN_KEY_VIOLATION;
}
