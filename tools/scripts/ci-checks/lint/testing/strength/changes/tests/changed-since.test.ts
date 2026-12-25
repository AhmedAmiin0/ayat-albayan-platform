import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { changedSince } from '../changed-since.ts';

const PAY = 'packages/money/src/pay/pay.ts';
const PAY_TEST = 'packages/money/src/pay/tests/pay.test.ts';
const OTHER = 'packages/money/src/pay/other.ts';
const START = {
  [PAY]: `import { a } from './a';\n\nexport const one = a(1);\nexport const two = a(2);\n`,
  [PAY_TEST]: `import { one } from '../pay';\n\none();\nrun();\n`,
  [OTHER]: 'export const other = 1;\n',
};
const made: string[] = [];
after(() => {
  for (const dir of made) rmSync(dir, { recursive: true });
});

/** What a branch with these edits changes (null deletes the file). */
function changesOf(edits: Readonly<Record<string, string | null>>): unknown {
  const cwd = mkdtempSync(join(tmpdir(), 'since-'));
  made.push(cwd);
  const git = (...args: string[]): string =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
      cwd,
      encoding: 'utf8',
    });
  const save = (files: Readonly<Record<string, string | null>>, name: string): void => {
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(dirname(join(cwd, file)), { recursive: true });
      if (text === null) rmSync(join(cwd, file));
      else writeFileSync(join(cwd, file), text);
    }
    git('add', '-A');
    git('commit', '-qm', name);
  };
  git('init', '-q');
  save(START, 'start');
  save(edits, 'edit');
  return changedSince('HEAD~1', cwd);
}

test('a new file is whole', () => {
  const file = 'packages/money/src/pay/new.ts';
  assert.deepEqual(changesOf({ [file]: 'export const n = 1;\n' }), [
    { file, added: true, changed: null },
  ]);
});

test('an old file comes with its changed lines of code', () => {
  assert.deepEqual(changesOf({ [PAY]: START[PAY].replace('a(2)', 'a(3)') }), [
    { file: PAY, added: false, changed: [4] },
  ]);
});

test('lines taken out count as a change of the lines around them', () => {
  assert.deepEqual(changesOf({ [PAY]: START[PAY].replace(/export const two.*\n/, '') }), [
    { file: PAY, added: false, changed: [3] },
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
    { file: PAY, added: false, changed: [3, 4] },
  ]);
});

test('a test taken out or cut brings the whole file it is named after', () => {
  const whole = [{ file: PAY, added: false, changed: null }];
  assert.deepEqual(changesOf({ [PAY_TEST]: null }), whole);
  assert.deepEqual(changesOf({ [PAY_TEST]: START[PAY_TEST].replace('run();\n', '') }), whole);
  assert.deepEqual(changesOf({ [PAY_TEST]: `${START[PAY_TEST]}more();\n` }), []);
});

test('a file deleted with its test leaves nothing to measure', () => {
  assert.deepEqual(changesOf({ [PAY]: null, [PAY_TEST]: null }), []);
});

test('a new file with the name of a deleted one is new', () => {
  const file = 'packages/money/src/x/pay.ts';
  assert.deepEqual(changesOf({ [PAY]: null, [file]: 'export const tax = 5;\n' }), [
    { file, added: true, changed: null },
  ]);
});
