import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nearTests } from '../near-tests.ts';

const TESTS = [
  'src/pay/pay.test.ts',
  'src/pay/Card/tests/Card.open.test.tsx',
  'src/pay/Card/fees/fees.test.ts',
  'src/pay/tests/total.test.ts',
  'src/pay/other/other.test.ts',
  'src/tests/app.test.ts',
  'src/payout/payout.test.ts',
];

test('the tests of its own folder and of the two folders above it', () => {
  assert.deepEqual(nearTests(['src/pay/Card/fees/fees.ts'], TESTS), [
    'src/pay/pay.test.ts',
    'src/pay/Card/tests/Card.open.test.tsx',
    'src/pay/Card/fees/fees.test.ts',
    'src/pay/tests/total.test.ts',
  ]);
});

test('no tests of a folder below or beside it, and each test once', () => {
  assert.deepEqual(nearTests(['src/pay/pay.ts', 'src/pay/total.ts'], TESTS), [
    'src/pay/pay.test.ts',
    'src/pay/tests/total.test.ts',
  ]);
});

test('the tests of the whole app only for a file that lies there', () => {
  assert.deepEqual(nearTests(['src/app.ts'], TESTS), ['src/tests/app.test.ts']);
});

test('the tests the branch itself writes run too, wherever they lie', () => {
  const own = ['src/payout/payout.test.ts'];
  const file = 'src/pay/Card/fees/fees.ts';
  assert.deepEqual(nearTests([file], TESTS, own), [...nearTests([file], TESTS), ...own]);
  assert.deepEqual(nearTests(['src/a/b/c/d.ts'], TESTS, own), own);
});

test('with none near, any one test: a run is what tells which lines hold code', () => {
  assert.deepEqual(nearTests(['src/a/b/c/d.ts'], TESTS), ['src/pay/pay.test.ts']);
  assert.deepEqual(nearTests(['src/a/b/c/d.ts'], []), []);
});
