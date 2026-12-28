/** Pattern for `ILIKE` that finds `term` anywhere, taking `%` and `_` in it literally. */
export function containsPattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, String.raw`\$&`)}%`;
}
