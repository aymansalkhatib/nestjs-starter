/** Recursively renames the keys of plain objects from snake_case or kebab-case to camelCase. */
export function toCamelCaseKeys(value: unknown): unknown {
  return renameKeys(value, (key) =>
    key.replace(/[-_]([a-z])/gi, (_, char: string) => char.toUpperCase()),
  );
}

/** Recursively renames the keys of plain objects from camelCase to snake_case. */
export function toSnakeCaseKeys(value: unknown): unknown {
  return renameKeys(value, toSnakeCase);
}

export function toSnakeCase(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function renameKeys(value: unknown, rename: (key: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => renameKeys(item, rename));
  if (!isPlainObject(value)) return value;

  // Object.fromEntries defines own properties, so a `__proto__` key in a request
  // body stays data instead of replacing the object's prototype.
  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [rename(key), renameKeys(nested, rename)]),
  );
}

// Class instances (Date, Buffer, streams) are values, not containers of keys to rename.
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
