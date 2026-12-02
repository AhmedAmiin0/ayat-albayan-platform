import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runGuard } from '../cli.mjs';

const run = (entries) => {
  const lines = [];
  const code = runGuard({
    log: (line) => lines.push(line),
    readFiles: () => new Map(Object.entries(entries)),
  });
  return { code, lines };
};

test('exits 0 and says so when nothing fails', () => {
  const { code, lines } = run({
    'packages/shared/src/finance/total.ts': 'export interface Total { amount: number }\n',
  });
  assert.equal(code, 0);
  assert.deepEqual(lines, ['shared-types: 0 failures (docs/62 part 3 §4)']);
});

test('exits 1 and lists each failure under a count', () => {
  const { code, lines } = run({
    'packages/shared/src/finance/total.ts':
      'export interface Total { amount: number; tax: number }\n',
    'apps/staff-web/src/features/finance/total.ts':
      'export interface Sum { tax: number; amount: number }\n',
  });
  assert.equal(code, 1);
  assert.equal(lines[0], 'shared-types: 1 failure (docs/62 part 3 §4)');
  assert.equal(lines.length, 3);
  assert.match(lines.at(-1) ?? '', /move it to its home and import it from there/);
});

test('exits 1 when a file does not parse, since the guard cannot read it', () => {
  const { code, lines } = run({
    'apps/staff-web/src/broken.ts': 'export interface Broken { a: string',
  });
  assert.equal(code, 1);
  assert.match(lines.join('\n'), /not parsed: apps\/staff-web\/src\/broken\.ts/);
});
