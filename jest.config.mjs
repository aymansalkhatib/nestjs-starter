/** Unit tests: `*.spec.ts` next to the source. No database, no network. */
export default {
  rootDir: 'src',
  testEnvironment: 'node',
  testRegex: String.raw`\.spec\.ts$`,
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: { [String.raw`\.ts$`]: ['ts-jest', { tsconfig: '<rootDir>/../tsconfig.json' }] },
  moduleNameMapper: {
    '^(core|domain|infrastructure|modules|shared|test-utils)/(.*)$': '<rootDir>/$1/$2',
  },
  setupFiles: ['<rootDir>/test-utils/silence-logger.ts'],
  coverageDirectory: '../coverage',
  collectCoverageFrom: [
    'core/**/*.ts',
    'infrastructure/**/*.ts',
    'modules/**/*.ts',
    'shared/**/*.ts',
    // Declarations and wiring: nothing to test.
    '!**/index.ts',
    '!**/*.d.ts',
    '!**/*.{dto,entity,enum,interface,module,types}.ts',
    '!**/translation-keys.ts',
    // Covered by the end-to-end tests, against a real server, database and Redis.
    '!**/*.{connection,controller,repository,seeder}.ts',
    '!infrastructure/database/{data-source,data-source-options,database-provisioning}.ts',
    '!infrastructure/notifications/disabled-*.ts',
  ],
  // `branches` is lower because the metadata of decorators compiles to branches nobody wrote.
  coverageThreshold: {
    global: { statements: 92, lines: 92, functions: 90, branches: 85 },
  },
};
