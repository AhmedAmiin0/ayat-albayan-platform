import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCoverage, touchedShare } from '../read-coverage.ts';

const span = (start: number, end: number) => ({
  start: { line: start, column: 0 },
  end: { line: end, column: 9 },
});
const MAP = {
  statementMap: { 0: span(1, 6), 1: span(2, 2), 2: span(3, 5) },
  s: { 0: 1, 1: 4, 2: 0 },
};
const change = (over: object) => ({
  ...{ file: 'packages/money/src/a.ts', added: false, whole: false, changed: [2] },
  ...over,
});
const summary = (pct: number | 'Unknown') => ({ lines: { pct }, branches: { pct } });

test('a changed line counts as tested when the closest statement around it ran', () => {
  assert.equal(touchedShare([1, 2], MAP), 100);
  assert.equal(touchedShare([2, 4], MAP), 50);
  assert.equal(touchedShare([3, 4, 5], MAP), 0);
});

test('a changed line in no statement (a type) needs no test', () => {
  assert.equal(touchedShare([2, 9], MAP), 100);
  assert.equal(touchedShare([9], MAP), 100);
});

test('each file gets its shares', () => {
  const file = '/repo/packages/money/src/a.ts';
  const json = { summary: { total: summary(50), [file]: summary(95) }, map: { [file]: MAP } };
  assert.deepEqual(
    readCoverage(json, '/repo', [change({}), change({ added: true, whole: true, changed: [] })]),
    [
      { ...change({}), lines: 95, branches: 95, touched: 100 },
      {
        ...change({ added: true, whole: true, changed: [] }),
        lines: 95,
        branches: 95,
        touched: null,
      },
    ],
  );
});

test('a file no test loads counts as untested', () => {
  const json = { summary: { total: summary('Unknown') }, map: {} };
  const none = { lines: 0, branches: 0, touched: 0 };
  assert.deepEqual(readCoverage(json, '/repo', [change({})]), [{ ...change({}), ...none }]);
  const empty = { summary: {}, map: {} };
  assert.deepEqual(readCoverage(empty, '/repo', [change({})]), [{ ...change({}), ...none }]);
});
