import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { mutable } from '../mutable.ts';

const FILES = ['src/pay/pay.ts', 'src/pay/pay.types.ts', 'src/other.ts'];
const root = mkdtempSync(join(tmpdir(), 'mutable-'));
for (const file of FILES) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), '');
}

test('of the changed files only those the patterns name are left', () => {
  const patterns = ['src/pay/**/*.ts', '!src/**/*.types.ts'];
  assert.deepEqual(mutable(root, patterns, FILES), ['src/pay/pay.ts']);
});

test('a file the patterns name but the branch leaves alone is not run', () => {
  assert.deepEqual(mutable(root, ['src/**/*.ts'], ['src/other.ts']), ['src/other.ts']);
  assert.deepEqual(mutable(root, ['src/pay/*.ts'], []), []);
});
