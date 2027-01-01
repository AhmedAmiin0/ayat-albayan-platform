// Which tests the mutation run starts for each file it changes (vitest.mutation.config.mts).
import { testsBeside } from '@ab/testing/tests-beside';
import { globSync } from 'node:fs';
import { posix } from 'node:path';
import { expect, test } from 'vitest';
import { DECISIONS } from './stryker.config.mjs';

const last = (file) =>
  DECISIONS.findLast((pattern) => posix.matchesGlob(file, pattern.replace(/^!/, '')));
const FILES = globSync('src/**/*.ts').filter((file) => /^[^!]/.test(last(file) ?? '!'));

test('every file has at least one test', () => {
  expect(FILES.length).toBeGreaterThan(30);
  expect(FILES.filter((file) => testsBeside([file]).length === 0)).toEqual([]);
});

test.each([
  ['word-marks.service.ts', 5],
  ['family-invoices.plan.ts', 1],
  ['reminders.rules.ts', 1],
])('%s has its tests, however they import it', (name, least) => {
  const file = FILES.find((path) => posix.basename(path) === name);
  expect(testsBeside([file]).length).toBeGreaterThanOrEqual(least);
});
