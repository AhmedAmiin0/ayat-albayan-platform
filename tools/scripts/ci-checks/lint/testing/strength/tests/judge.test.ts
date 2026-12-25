import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judge } from '../judge.ts';

const row = (lines: number, branches: number, added: boolean) => ({
  file: 'a.ts',
  lines,
  branches,
  added,
});

test('a new file at 90 % of its lines and 80 % of its branches passes', () => {
  assert.equal(judge(row(90, 80, true)), 'ok');
});

test('a new file below one of the two limits fails', () => {
  assert.equal(judge(row(89.9, 100, true)), 'fail');
  assert.equal(judge(row(100, 79.9, true)), 'fail');
});

test('a file that was there before is shown, not failed', () => {
  assert.equal(judge(row(89.9, 100, false)), 'weak');
  assert.equal(judge(row(100, 79.9, false)), 'weak');
  assert.equal(judge(row(90, 80, false)), 'ok');
});
