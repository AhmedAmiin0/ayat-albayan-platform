import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mutable } from '../mutable.ts';

const FILES = ['src/pay/pay.ts', 'src/pay/pay.types.ts', 'src/other.ts'];

test('of the changed files only those the patterns name are left', () => {
  assert.deepEqual(mutable(['src/pay/**/*.ts', '!src/**/*.{types,keys}.ts'], FILES), [
    'src/pay/pay.ts',
  ]);
  assert.deepEqual(mutable(['src/**/*.ts'], ['src/other.ts']), ['src/other.ts']);
  assert.deepEqual(mutable(['src/pay/*.ts'], []), []);
});

test('as in a mutation run, a later pattern takes a file in again', () => {
  const patterns = ['src/**/*.ts', '!src/**/*.types.ts', 'src/pay/pay.types.ts'];
  assert.deepEqual(mutable(patterns, FILES), FILES);
});
