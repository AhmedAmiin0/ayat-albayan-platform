import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testsSince } from '../tests-since.ts';
import { branchWith, PAY, PAY_TEST, START } from './made-branch.fixture.ts';

const PAGE_TEST = 'packages/money/src/page/tests/page.test.tsx';
const testsOf = (edits: Readonly<Record<string, string | null>>): string[] =>
  testsSince('HEAD~1', branchWith(edits));

test('a new test and one with another line, wherever they lie', () => {
  const edits = {
    [PAGE_TEST]: 'expect(1);\n',
    [PAY_TEST]: `${START[PAY_TEST]}expect(two);\n`,
    [PAY]: START[PAY].replace('a(2)', 'a(3)'),
  };
  assert.deepEqual(testsOf(edits).toSorted(), [PAGE_TEST, PAY_TEST]);
});

test('no test that is gone, only moved or only has another comment or import path', () => {
  assert.deepEqual(testsOf({ [PAY_TEST]: null }), []);
  const moved = START[PAY_TEST].replace(`'../pay'`, `'../../pay/pay'`);
  assert.deepEqual(
    testsOf({ [PAY_TEST]: null, [PAGE_TEST.replace('page.test.tsx', 'pay.test.ts')]: moved }),
    [],
  );
  assert.deepEqual(testsOf({ [PAY_TEST]: `// why\n${START[PAY_TEST]}` }), []);
});
