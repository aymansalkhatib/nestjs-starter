import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findProblems, flatten, generateTypes, placeholdersOf } from './i18n-sync.mts';

const messages = (entries: Record<string, string>) => new Map(Object.entries(entries));

test('flattens nested objects into dotted keys', () => {
  const result = flatten({ errors: { not_found: 'Not found' }, title: 'City' }, 'city');

  assert.deepEqual(
    [...result],
    [
      ['city.errors.not_found', 'Not found'],
      ['city.title', 'City'],
    ],
  );
});

test('lists each placeholder once, sorted', () => {
  assert.deepEqual(placeholdersOf('{min} to {max}, at least {min}'), ['max', 'min']);
});

test('accepts languages that match', () => {
  const languages = new Map([
    ['en', messages({ wait: 'Wait {seconds}s' })],
    ['ar', messages({ wait: 'انتظر {seconds} ثانية' })],
  ]);

  assert.deepEqual(findProblems(languages), []);
});

test('reports a key missing from any language, whichever one it is', () => {
  const languages = new Map([
    ['en', messages({ a: 'A' })],
    ['ar', messages({ b: 'ب' })],
  ]);

  assert.deepEqual(findProblems(languages), ['a: no text for "ar"', 'b: no text for "en"']);
});

test('reports an empty text and different placeholders', () => {
  const languages = new Map([
    ['en', messages({ a: ' ', b: 'Wait {seconds}s' })],
    ['ar', messages({ a: 'أ', b: 'انتظر {minutes}' })],
  ]);

  assert.deepEqual(findProblems(languages), [
    'a: no text for "en"',
    'b: the {placeholders} differ between languages',
  ]);
});

test('types the placeholders each key needs', () => {
  const types = generateTypes(messages({ b: 'Wait {seconds}s', a: 'Hello' }));

  assert.match(types, /'a': undefined;\n {2}'b': \{ seconds: string \| number \};/);
});
