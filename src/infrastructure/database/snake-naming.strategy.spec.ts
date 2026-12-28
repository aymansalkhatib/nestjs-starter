import { SnakeNamingStrategy } from './snake-naming.strategy';

describe('SnakeNamingStrategy', () => {
  const strategy = new SnakeNamingStrategy();

  it.each([
    ['createdAt', 'created_at'],
    ['nameEn', 'name_en'],
    ['photoURL', 'photo_url'],
    ['apiKeyHash', 'api_key_hash'],
    ['line2Address', 'line2_address'],
  ])('names the column of %s %s', (property, column) => {
    expect(strategy.columnName(property, undefined, [])).toBe(column);
  });

  it('prefixes the columns of an embedded object', () => {
    expect(strategy.columnName('zipCode', undefined, ['homeAddress'])).toBe(
      'home_address_zip_code',
    );
  });

  it('names a join column after the relation', () => {
    expect(strategy.joinColumnName('homeCity', 'id')).toBe('home_city_id');
  });

  it('gives keys and indexes a readable prefix, without the schema', () => {
    expect(strategy.primaryKeyName('app.areas')).toBe('pk_areas');
    expect(strategy.foreignKeyName('app.areas', ['city_id'])).toBe('fk_areas_city_id');
    expect(strategy.uniqueConstraintName('areas', ['city_id', 'name_en'])).toBe(
      'uq_areas_city_id_name_en',
    );
    expect(strategy.indexName('areas', ['city_id'])).toBe('idx_areas_city_id');
  });

  it('shortens names Postgres would cut, and keeps them distinct', () => {
    const columns = ['a_rather_long_column_name', 'another_rather_long_column_name'];

    const first = strategy.indexName('some_table', [...columns, 'one']);
    const second = strategy.indexName('some_table', [...columns, 'two']);

    expect(first).toHaveLength(63);
    expect(second).toHaveLength(63);
    expect(first).not.toBe(second);
  });
});
