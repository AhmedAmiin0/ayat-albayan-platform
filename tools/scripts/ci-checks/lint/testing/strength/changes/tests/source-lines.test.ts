import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codeLines, newBindings } from '../source-lines.ts';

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
