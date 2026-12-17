import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileOffences } from '../tokens.mjs';

const F = 'apps/staff-web/src/p/Card.tsx';
const whys = (text) => fileOffences(text, F).map((o) => o.why);

test('a vertical overflow class in className, cn() or a const is found, with any variant', () => {
  assert.equal(whys('const a = <div className="overflow-y-auto" />;').length, 1);
  assert.equal(whys("const a = cn('p-2', 'sm:overflow-auto');").length, 1);
  const template = 'export const box = `md:overflow-scroll ${x} lg:overflow-y-scroll`;';
  assert.equal(whys(template).length, 2);
});

test('a max-h cap beside the overflow class is named', () => {
  assert.match(whys("const a = 'max-h-56 overflow-y-auto';")[0], /max-h cap/);
});

test('sideways, hidden and visible overflow pass', () => {
  const ok = "const a = 'overflow-x-auto overflow-hidden overflow-visible overflow-y-hidden';";
  assert.deepEqual(whys(ok), []);
});

test('a lookalike word is not a class', () => {
  assert.deepEqual(whys("const a = 'my-overflow-auto-note';"), []);
});

test('paneScroll and railThread imports are found, renamed or not', () => {
  const text = "import { paneScroll, railThread as side, cn } from '@ab/web-kit';\n";
  assert.equal(whys(text).length, 2);
  assert.deepEqual(whys("import { cn } from '@ab/web-kit';\n"), []);
});

test('the line of each finding is reported', () => {
  const [found] = fileOffences("\n\nconst a = 'overflow-auto';\n", F);
  assert.equal(found.line, 3);
});
