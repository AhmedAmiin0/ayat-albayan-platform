import assert from 'node:assert/strict';
import { test } from 'node:test';
import { report } from '../report.ts';

const row = (file: string, lines: number, added: boolean) => ({
  file,
  lines,
  branches: 100,
  added,
});

test('the table names every file with its verdict, the failing ones first', () => {
  const lines = report([row('a.ts', 100, false), row('b.ts', 12.5, false), row('c.ts', 0, true)]);
  assert.deepEqual(lines.slice(-3), [
    '| c.ts | 0 | 100 | new file below 90 / 80: add tests |',
    '| b.ts | 12.5 | 100 | below 90 / 80 (was there before) |',
    '| a.ts | 100 | 100 | ok |',
  ]);
});

test('without a changed logic file it says so', () => {
  assert.deepEqual(report([]), ['No changed logic file.']);
});
