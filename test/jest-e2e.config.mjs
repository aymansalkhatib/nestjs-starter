/** End-to-end tests: the real app against the Postgres and Redis of `docker compose up`. */
export default {
  rootDir: '..',
  roots: ['<rootDir>/test'],
  testEnvironment: 'node',
  testRegex: String.raw`\.e2e-spec\.ts$`,
  testTimeout: 30_000,
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: { [String.raw`\.ts$`]: ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }] },
  moduleNameMapper: {
    '^(core|domain|infrastructure|modules|shared|test-utils)/(.*)$': '<rootDir>/src/$1/$2',
  },
  globalSetup: '<rootDir>/test/support/reset-database.ts',
  setupFiles: ['<rootDir>/src/test-utils/silence-logger.ts'],
};
