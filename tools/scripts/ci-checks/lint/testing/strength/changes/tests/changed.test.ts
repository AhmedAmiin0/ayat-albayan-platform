import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pairMoves, parseEntries, parseHunks, parsePatch } from '../changed.ts';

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
  assert.deepEqual(
    pairMoves(entries, () => true),
    [
      { old: 'old/a.ts', file: 'new/a.ts' },
      { old: null, file: 'new/c.ts' },
      { old: 'old/b.ts', file: null },
    ],
  );
});

test('of two deleted files with one name each goes to one added file at most', () => {
  const entries = parseEntries('A\tn/a.ts\nA\tm/a.ts\nD\to/a.ts\n');
  assert.deepEqual(
    pairMoves(entries, () => true),
    [
      { old: 'o/a.ts', file: 'n/a.ts' },
      { old: null, file: 'm/a.ts' },
    ],
  );
});

test('two files that share only their name are one deleted and one new', () => {
  const entries = parseEntries('A\tnew/a.ts\nD\told/a.ts\n');
  const asked: string[] = [];
  const isSame = (old: string, file: string): boolean => {
    asked.push(`${old} ${file}`);
    return false;
  };
  assert.deepEqual(pairMoves(entries, isSame), [
    { old: null, file: 'new/a.ts' },
    { old: 'old/a.ts', file: null },
  ]);
  assert.deepEqual(asked, ['old/a.ts new/a.ts']);
});

test('hunks give the lines taken out and put in', () => {
  const text = '@@ -3 +3,2 @@ const a\n-x\n+y\n+z\n@@ -9,2 +11,0 @@\n-p\n-q\n';
  assert.deepEqual(parseHunks(text), [
    { removed: [3], added: [3, 4], at: 3 },
    { removed: [9, 10], added: [], at: 11 },
  ]);
});

test('a patch gives the hunks of every file under its new name', () => {
  const one =
    'diff --git a/a.ts b/n/a.ts\n--- a/a.ts\n+++ b/n/a.ts\n@@ -1 +1 @@\n-x\n+diff --git y\n';
  const two = 'diff --git a/b.ts b/b.ts\n--- a/b.ts\n+++ b/b.ts\n@@ -4 +4,2 @@\n-x\n+y\n+z\n';
  const gone = 'diff --git a/c.ts b/c.ts\n--- a/c.ts\n+++ /dev/null\n@@ -1 +0,0 @@\n-x\n';
  assert.deepEqual(
    [...parsePatch(one + two + gone)],
    [
      ['n/a.ts', [{ removed: [1], added: [1], at: 1 }]],
      ['b.ts', [{ removed: [4], added: [4, 5], at: 4 }]],
    ],
  );
});
