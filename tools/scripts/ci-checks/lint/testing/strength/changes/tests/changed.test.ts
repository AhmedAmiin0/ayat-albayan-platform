import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pairMoves, parseEntries, parseHunks } from '../changed.ts';

test('entries are read with their old and new name', () => {
  const text = 'A\ta.ts\nM\tb.ts\nD\tc.ts\nR087\td.ts\te/d.ts\n';
  assert.deepEqual(parseEntries(text), [
    { old: null, file: 'a.ts' },
    { old: 'b.ts', file: 'b.ts' },
    { old: 'c.ts', file: null },
    { old: 'd.ts', file: 'e/d.ts' },
  ]);
  assert.deepEqual(parseEntries(''), []);
});

test('a small file that comes out as deleted and added is one that moved', () => {
  const entries = parseEntries('A\tnew/a.ts\nD\told/a.ts\nD\told/b.ts\nA\tnew/c.ts\n');
  assert.deepEqual(pairMoves(entries), [
    { old: 'old/a.ts', file: 'new/a.ts' },
    { old: null, file: 'new/c.ts' },
    { old: 'old/b.ts', file: null },
  ]);
});

test('of two deleted files with one name each goes to one added file at most', () => {
  const entries = parseEntries('A\tn/a.ts\nA\tm/a.ts\nD\to/a.ts\n');
  assert.deepEqual(pairMoves(entries), [
    { old: 'o/a.ts', file: 'n/a.ts' },
    { old: null, file: 'm/a.ts' },
  ]);
});

test('hunks give the lines taken out and put in', () => {
  const text = '@@ -3 +3,2 @@ const a\n-x\n+y\n+z\n@@ -9,2 +11,0 @@\n-p\n-q\n';
  assert.deepEqual(parseHunks(text), [
    { removed: [3], added: [3, 4], at: 3 },
    { removed: [9, 10], added: [], at: 11 },
  ]);
});
