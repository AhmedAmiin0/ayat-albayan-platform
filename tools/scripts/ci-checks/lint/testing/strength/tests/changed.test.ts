import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseChanges, parseTouched } from '../changed.ts';

test('added and changed files are read, a deleted one is left out', () => {
  const text = 'A\tpackages/money/src/a.ts\nM\tapps/api/src/b.ts\nD\tapps/api/src/c.ts\n';
  assert.deepEqual(parseChanges(text), [
    { file: 'packages/money/src/a.ts', added: true },
    { file: 'apps/api/src/b.ts', added: false },
  ]);
});

test('a moved file counts under its new name and is not new', () => {
  assert.deepEqual(parseChanges('R087\tapps/api/src/a.ts\tapps/api/src/b/a.ts\n'), [
    { file: 'apps/api/src/b/a.ts', added: false },
  ]);
});

test('nothing changed', () => {
  assert.deepEqual(parseChanges(''), []);
  assert.deepEqual([...parseTouched('')], []);
});

test('a file that only moved or only names other import paths is not touched', () => {
  const moved = '0\t0\t\0apps/api/src/a.ts\0apps/api/src/b/a.ts\0';
  const movedAndChanged = '2\t0\t\0apps/api/src/c.ts\0apps/api/src/b/c.ts\0';
  const text = `1\t0\tapps/api/src/d.ts\0${moved}${movedAndChanged}0\t3\tapps/api/src/e.ts\0`;
  assert.deepEqual(
    [...parseTouched(text)],
    ['apps/api/src/d.ts', 'apps/api/src/b/c.ts', 'apps/api/src/e.ts'],
  );
});
