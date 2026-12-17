import assert from 'node:assert/strict';
import { test } from 'node:test';
import { treeOf } from '../../tree.mjs';
import { EXCEPTIONS } from '../exceptions.mjs';
import { scrollGate } from '../run.mjs';

const CARD = 'apps/staff-web/src/features/p/Card/Card.tsx';
const BOX = "export const box = 'max-h-56 overflow-y-auto';\n";

const run = (files) => {
  const lines = [];
  const code = scrollGate(treeOf(new Map(Object.entries(files))), (l) => lines.push(l));
  return { code, lines };
};

test('a scroller inside the page fails with its file and line', () => {
  const { code, lines } = run({ [CARD]: BOX });
  assert.equal(code, 1);
  assert.match(lines[0], /Card\.tsx:1 overflow-y-auto with a max-h cap/);
});

test('a listed exception, a test and a showcase pass', () => {
  const [allowed] = [...EXCEPTIONS.keys()];
  const { code } = run({
    [allowed]: BOX,
    'apps/staff-web/src/features/p/Card/tests/Card.test.tsx': BOX,
    'packages/web-kit/src/ui/Card/Card.showcase.tsx': BOX,
  });
  assert.equal(code, 0);
});

test('files outside staff-web and web-kit are not read', () => {
  assert.equal(run({ 'apps/family-web/src/p/Card.tsx': BOX }).code, 0);
});

test('every exception names a reason', () => {
  [...EXCEPTIONS.values()].forEach((why) => assert.ok(why.length > 10));
});
