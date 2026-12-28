const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Today's calendar date in UTC, as `YYYY-MM-DD`. */
export function todayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** True for a real calendar date in `YYYY-MM-DD` form. Example: `2023-02-29` is rejected. */
export function isDateOnly(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
