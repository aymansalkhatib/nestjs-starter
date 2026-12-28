import { toCamelCaseKeys, toSnakeCaseKeys } from './case-converter.util';

describe('toCamelCaseKeys', () => {
  it('converts snake_case and kebab-case keys recursively', () => {
    const input = { first_name: 'a', nested_obj: { 'created-at': 1 } };

    expect(toCamelCaseKeys(input)).toEqual({ firstName: 'a', nestedObj: { createdAt: 1 } });
  });

  it('maps over arrays of objects', () => {
    expect(toCamelCaseKeys([{ user_id: 1 }, { user_id: 2 }])).toEqual([
      { userId: 1 },
      { userId: 2 },
    ]);
  });

  it('keeps class instances such as Date and Buffer untouched', () => {
    const createdAt = new Date();
    const content = Buffer.from('x');

    const result = toCamelCaseKeys({ created_at: createdAt, content }) as Record<string, unknown>;

    expect(result.createdAt).toBe(createdAt);
    expect(result.content).toBe(content);
  });

  it('returns primitives and null unchanged', () => {
    expect(toCamelCaseKeys(null)).toBeNull();
    expect(toCamelCaseKeys(42)).toBe(42);
    expect(toCamelCaseKeys('snake_value')).toBe('snake_value');
  });

  it('keeps a __proto__ key as plain data', () => {
    const body: unknown = JSON.parse('{"__proto__": {"is_admin": true}}');

    const result = toCamelCaseKeys(body) as { isAdmin?: boolean };

    expect(result.isAdmin).toBeUndefined();
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
  });
});

describe('toSnakeCaseKeys', () => {
  it('converts camelCase keys recursively, including inside arrays', () => {
    const input = [{ firstName: 'a', nestedObj: { createdAt: 1 } }];

    expect(toSnakeCaseKeys(input)).toEqual([{ first_name: 'a', nested_obj: { created_at: 1 } }]);
  });

  it('is the inverse of toCamelCaseKeys', () => {
    const camel = { firstName: 'a', lastName: 'b' };

    expect(toCamelCaseKeys(toSnakeCaseKeys(camel))).toEqual(camel);
  });
});
