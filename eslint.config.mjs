import js from '@eslint/js';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const TEST_FILES = ['**/*.spec.ts', '**/*.e2e-spec.ts', 'test/**/*.ts', 'src/test-utils/**/*.ts'];

/** One error format for the whole API: see .claude/rules/api.md. */
const NEST_EXCEPTIONS = {
  regex: '^@nestjs/common$',
  importNamePattern: '(?<!^Http)Exception$',
  message: 'Throw an AppException, so every error keeps the same shape and code format.',
};

/**
 * Forbids imports in production code: Nest's exceptions everywhere, plus the paths given
 * for that layer (.claude/rules/architecture.md). The last block that matches a file wins.
 */
const forbidImports = (files, ...patterns) => ({
  files,
  ignores: TEST_FILES,
  rules: { 'no-restricted-imports': ['error', { patterns: [NEST_EXCEPTIONS, ...patterns] }] },
});

export default defineConfig([
  globalIgnores(['coverage', 'dist', 'src/infrastructure/i18n/translation-keys.ts']),
  js.configs.recommended,
  {
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.{ts,mts}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    plugins: { 'simple-import-sort': simpleImportSort },
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      'no-console': 'error',
      'simple-import-sort/exports': 'error',
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            ['^\\u0000'],
            ['^node:', '^@nestjs/', '^@?\\w'],
            ['^core/', '^domain/', '^infrastructure/', '^modules/', '^shared/', '^test-utils/'],
            ['^\\.'],
          ],
        },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  forbidImports(['src/**/*.ts']),
  forbidImports(['src/domain/**/*.ts', 'src/shared/**/*.ts'], {
    regex: '^(\\.\\./)*(core|infrastructure|modules)/',
    message:
      'domain/ and shared/ are leaves: they never import core/, infrastructure/ or modules/.',
  }),
  forbidImports(['src/core/**/*.ts', 'src/infrastructure/**/*.ts'], {
    regex: '^(\\.\\./)*modules/',
    message:
      'core/ and infrastructure/ never import a feature module. Invert the dependency instead.',
  }),
  forbidImports(['src/modules/**/*.ts'], {
    regex: '^(modules/|(\\.\\./)+)[^/.]+/repositories/',
    message: "Never reach into another module's repository: call its service.",
  }),
  {
    files: ['src/scripts/**/*.ts', 'tools/**/*.mts'],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-floating-promises': [
        'error',
        { allowForKnownSafeCalls: [{ from: 'package', package: 'node:test', name: 'test' }] },
      ],
    },
  },
  {
    files: TEST_FILES,
    languageOptions: { globals: globals.jest },
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/unbound-method': 'off',
    },
  },
]);
