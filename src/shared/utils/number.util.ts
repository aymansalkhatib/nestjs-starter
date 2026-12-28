const INTEGER_PATTERN = /^-?\d+$/;

/**
 * Reads the digits of a query string or a route as a number, and returns anything else as it
 * is. `Number()` alone would also turn `''` into 0, `true` into 1 and `[5]` into 5.
 */
export function parseIntegerText(value: unknown): unknown {
  return typeof value === 'string' && INTEGER_PATTERN.test(value) ? Number(value) : value;
}
