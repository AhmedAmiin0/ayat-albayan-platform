import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changedSince } from '../changed-since.ts';
import { branchWith, PAY, PAY_TEST, START } from './made-branch.fixture.ts';

const changesOf = (edits: Readonly<Record<string, string | null>>, start = {}): unknown =>
  changedSince('HEAD~1', branchWith(edits, start));

test('a new file is whole', () => {
  const file = 'packages/money/src/pay/new.ts';
  assert.deepEqual(changesOf({ [file]: 'export const n = 1;\n' }), [
    { file, added: true, whole: true, changed: [] },
  ]);
});

test('an old file comes with its changed lines of code', () => {
  assert.deepEqual(changesOf({ [PAY]: START[PAY].replace('a(2)', 'a(3)') }), [
    { file: PAY, added: false, whole: false, changed: [4] },
  ]);
});

test('lines taken out count as a change of the lines around them', () => {
  assert.deepEqual(changesOf({ [PAY]: START[PAY].replace(/export const two.*\n/, '') }), [
    { file: PAY, added: false, whole: false, changed: [3] },
  ]);
});

test('only a comment or an import path: nothing changed', () => {
  assert.deepEqual(changesOf({ [PAY]: START[PAY].replace(`'./a';\n`, `'@/b';\n// why\n`) }), []);
});

test('a moved file with another import path: nothing changed', () => {
  const moved = START[PAY].replace(`'./a'`, `'@/pay/a'`);
  assert.deepEqual(changesOf({ [PAY]: null, 'packages/money/src/x/pay.ts': moved }), []);
});

test('an import that brings something else changes the lines that use it', () => {
  assert.deepEqual(changesOf({ [PAY]: START[PAY].replace('{ a }', '{ b as a }') }), [
    { file: PAY, added: false, whole: false, changed: [3, 4] },
  ]);
});

const WHOLE = [{ file: PAY, added: false, whole: true, changed: [] }];

test('a test that is deleted or checks less brings the whole file it is named after', () => {
  assert.deepEqual(changesOf({ [PAY_TEST]: null }), WHOLE);
  assert.deepEqual(changesOf({ [PAY_TEST]: START[PAY_TEST].replace('one();\n', '') }), []);
  assert.deepEqual(changesOf({ [PAY_TEST]: START[PAY_TEST].replace(/it\(.*\n/, '') }), WHOLE);
});

test('a test that is only reworded or longer brings nothing', () => {
  assert.deepEqual(changesOf({ [PAY_TEST]: START[PAY_TEST].replace('pays', 'is paid') }), []);
  assert.deepEqual(changesOf({ [PAY_TEST]: `${START[PAY_TEST]}expect(two);\n` }), []);
});

test('the changed lines are kept when the test goes with them', () => {
  const edits = { [PAY]: START[PAY].replace('a(2)', 'a(3)'), [PAY_TEST]: null };
  assert.deepEqual(changesOf(edits), [{ file: PAY, added: false, whole: true, changed: [4] }]);
});

test('a unit that gets its own folder and split tests brings only its own file', () => {
  const folder = 'packages/money/src/pay/pay';
  const edits = {
    ...{ [PAY]: null, [PAY_TEST]: null, [`${folder}/pay.ts`]: START[PAY] },
    ...{ [`${folder}/tests/one.test.ts`]: 'expect(one);\n' },
  };
  assert.deepEqual(changesOf(edits), [
    { file: `${folder}/pay.ts`, added: false, whole: true, changed: [] },
  ]);
});

test('another path in a mock or a late import is no change', () => {
  const late = `${START[PAY]}export const late = () => import('./late');\n`;
  assert.deepEqual(changesOf({ [PAY]: late.replace("'./late'", "'@/late'") }, { [PAY]: late }), []);
});

test('a file deleted with its test leaves nothing to measure', () => {
  assert.deepEqual(changesOf({ [PAY]: null, [PAY_TEST]: null }), []);
});

test('a new file with the name of a deleted one is new', () => {
  const file = 'packages/money/src/x/pay.ts';
  assert.deepEqual(changesOf({ [PAY]: null, [file]: 'export const tax = 5;\n' }), [
    { file, added: true, whole: true, changed: [] },
  ]);
});
