import assert from 'node:assert/strict';
import { test } from 'node:test';
import { report } from '../report.ts';
import type { Covered } from '../../strength.types.ts';

const row = (file: string, over: Partial<Covered>): Covered => ({
  ...{ file, added: false, whole: false, changed: [1], lines: 100, branches: 100, touched: 100 },
  ...over,
});

test('the table names every file with its verdict, the failing ones first', () => {
  const lines = report([
    row('a.ts', {}),
    row('b.ts', { lines: 12.5 }),
    row('c.ts', { added: true, whole: true, changed: [], touched: null, lines: 0 }),
    row('d.ts', { touched: 50 }),
  ]);
  assert.deepEqual(lines.slice(-4), [
    '| c.ts | new | 0 | 100 | add tests |',
    '| d.ts | 50 | 100 | 100 | add tests |',
    '| b.ts | 100 | 12.5 | 100 | the rest is below 90 / 80 |',
    '| a.ts | 100 | 100 | 100 | ok |',
  ]);
});

test('without a changed logic file it says so', () => {
  assert.deepEqual(report([]), ['No changed logic file.']);
});
