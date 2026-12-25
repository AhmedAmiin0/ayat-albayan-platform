import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filesOfTest } from '../files-of-test.ts';

const TRACKED = [
  'a/pay/pay.ts',
  'a/pay/fee.ts',
  'a/pay/pay.test.ts',
  'a/pay/tests/pay.late.test.ts',
  'a/pay/deep/deep.ts',
];

test('a test is about the file it is named after', () => {
  assert.deepEqual(filesOfTest('a/pay/pay.test.ts', TRACKED), ['a/pay/pay.ts']);
  assert.deepEqual(filesOfTest('a/pay/tests/pay.late.test.ts', TRACKED), ['a/pay/pay.ts']);
});

test('one with a name of its own is about its whole folder', () => {
  assert.deepEqual(filesOfTest('a/pay/edges.test.ts', TRACKED), ['a/pay/pay.ts', 'a/pay/fee.ts']);
});

test('one that went together with its file is about nothing that is left', () => {
  assert.deepEqual(
    filesOfTest('a/pay/gone.test.ts', TRACKED, new Map([['a/pay/gone.ts', null]])),
    [],
  );
});

test('one named after a file that moved is about it at its new place', () => {
  const gone = new Map([['a/pay/gone.ts', 'a/pay/gone/gone.ts']]);
  assert.deepEqual(filesOfTest('a/pay/gone.test.ts', TRACKED, gone), ['a/pay/gone/gone.ts']);
});
