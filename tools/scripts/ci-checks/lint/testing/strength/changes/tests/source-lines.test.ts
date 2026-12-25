import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codeLines, isSameCode, newBindings } from '../source-lines.ts';

const FILE = `import { addDays } from './days';
import {
  a,
  type B,
} from '@/x';
// why

/** a
 * b */
export const one = 1;
export { two } from './two';
const lazy = () => import('./lazy');
`;

test('code lines are those that are no import, comment or blank line', () => {
  assert.deepEqual([...codeLines(FILE)], [10, 12]);
});

test('another path, order or grouping of imports brings no new binding', () => {
  const moved = `import { type B } from '@/y';\nimport { a, addDays } from '@/z';\n`;
  assert.deepEqual(newBindings(FILE, moved), []);
});

test('a binding that now stands for something else is new', () => {
  const text = FILE.replace('{ addDays }', '{ addWeeks as addDays }');
  assert.deepEqual(newBindings(FILE, text), ['addDays']);
  assert.deepEqual(newBindings(FILE, `import * as days from './days';\n`), ['days']);
});

test('two texts are the same code when at least half of the lines of each are in the other', () => {
  const [one, two, three] = ['a();', 'b();', 'c();'];
  assert.equal(isSameCode(`${one}\n${two}`, `// moved\n${two}\n${three}`), true);
  assert.equal(isSameCode(one, `${one}\n${two}\n${three}`), false);
  assert.equal(isSameCode(one, two), false);
});

test('files without code, such as two barrels, are the same code', () => {
  assert.equal(isSameCode(`export * from './a';`, `export * from './b';`), true);
  assert.equal(isSameCode(`export * from './a';`, 'a();'), false);
});
