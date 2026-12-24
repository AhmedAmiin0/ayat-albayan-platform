// `check.sh tests` with a stand-in for node: age is installed for this check only, so a test of the
// lock that is skipped there has run nowhere.
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runRestore } from '../run-restore.ts';
import type { RestoreRun } from '../run-restore.types.ts';

const DATABASE = fileURLToPath(new URL('../../../', import.meta.url));
const OWN = [
  'restore/testing/tests/check.test.ts',
  'restore/testing/damage/tests/programs.test.ts',
];
const NIGHT = ['backup/tests/dump-age.test.ts', 'backup/tests/vault.test.ts'];

const runWith = (node: string): RestoreRun =>
  runRestore('testing/check.sh', {
    args: ['tests'],
    files: { 'work/.keep': '' },
    programs: { node },
  });

test('every test that asks for the real age runs, those of the night as well', () => {
  const run = runWith("printf '# tests 3\\n# skipped 0\\n'");
  assert.equal(run.status, 0, run.log);
  const [call = '', ...others] = run.calls;
  assert.deepEqual(others, []);
  assert.match(call, /^node --import tsx --test --test-reporter=tap storage\/database\//);
  const wanted = [...OWN, ...(existsSync(`${DATABASE}backup`) ? NIGHT : [])];
  for (const file of wanted) assert.ok(call.includes(` storage/database/${file}`), file);
  assert.match(run.log, /3 tests/);
});

test('a test that fails is red and told', () => {
  const run = runWith('echo "not ok 1 - the lock"; exit 1');
  assert.equal(run.status, 1);
  assert.match(run.log, /not ok 1 - the lock/);
});

test('a test that is skipped is red and named, and so is an answer that does not say it', () => {
  const skipped = "printf 'ok 1 - the lock # SKIP no age\\n# tests 3\\n# skipped 1\\n'";
  assert.match(runWith(skipped).log, /ok 1 - the lock # SKIP no age\n::error::/);
  for (const node of [skipped, 'echo "# tests 3"', '']) {
    const run = runWith(node);
    assert.equal(run.status, 1, node);
    assert.match(run.log, /::error::.*skipped/);
  }
});

test('nothing is left in the folder of the copy: key.sh refuses one that is not empty', () => {
  const run = runRestore('testing/check.sh', {
    args: ['tests'],
    sign: false,
    env: { CI: 'true' },
    files: { 'work/.keep': '' },
    programs: { node: "printf '# tests 3\\n# skipped 0\\n'" },
  });
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(readdirSync(join(run.folder, 'work')), ['.keep']);
});
