import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judge } from '../judge.ts';
import type { Covered } from '../../strength.types.ts';

const row = (over: Partial<Covered>): Covered => ({
  ...{
    file: 'a.ts',
    added: false,
    whole: false,
    changed: [1],
    lines: 100,
    branches: 100,
    touched: 100,
  },
  ...over,
});
const fresh = (lines: number, branches: number): Covered =>
  row({ added: true, whole: true, changed: [], touched: null, lines, branches });

test('a new file at 90 % of its lines and 80 % of its branches passes', () => {
  assert.equal(judge(fresh(90, 80)), 'ok');
});

test('a new file below one of the two limits fails', () => {
  assert.equal(judge(fresh(89.9, 100)), 'fail');
  assert.equal(judge(fresh(100, 79.9)), 'fail');
});

test('of an old file 90 % of the changed lines must be tested', () => {
  assert.equal(judge(row({ touched: 89.9 })), 'fail');
  assert.equal(judge(row({ touched: 90 })), 'ok');
});

test('also when its test was cut in the same change', () => {
  assert.equal(judge(row({ whole: true, touched: 0 })), 'fail');
});

test('the rest of an old file is only named', () => {
  assert.equal(judge(row({ lines: 20 })), 'weak');
  assert.equal(judge(row({ branches: 79.9 })), 'weak');
  assert.equal(judge(row({ whole: true, changed: [], touched: null, lines: 20 })), 'weak');
});
