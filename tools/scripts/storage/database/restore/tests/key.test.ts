// key.sh: the lock of one run. Its private half never leaves the closed folder.
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const PUBLIC = `age1${'q'.repeat(58)}`;
const SECRET = 'AGE-SECRET-KEY-1INVENTED';
const MAKES = [
  'case "$1" in',
  `-o) echo 'Public key: ${PUBLIC}' >&2; echo '${SECRET}' > "$2" ;;`,
  `-y) grep -q SECRET "$2" && echo '${PUBLIC}' ;;`,
  'esac',
].join('\n');

const mode = (run: RestoreRun, path: string): number =>
  statSync(join(run.folder, path)).mode & 0o777;

test('two halves: the private one closed in the folder, only the public one to hand out', () => {
  const run = runRestore('key.sh', { programs: { 'age-keygen': MAKES } });
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file('work/key.txt'), `${SECRET}\n`);
  assert.equal(run.file('work/public/recipient.txt'), `${PUBLIC}\n`);
  assert.deepEqual([mode(run, 'work'), mode(run, 'work/key.txt')], [0o700, 0o600]);
  assert.doesNotMatch(run.log, /SECRET|age1/);
});

test('the folder of a restore that has begun is closed to others too', () => {
  const files = { 'work/left.txt': 'x' };
  const run = runRestore('key.sh', { files, programs: { 'age-keygen': MAKES } });
  assert.equal(run.status, 0, run.log);
  assert.equal(mode(run, 'work'), 0o700);
});

test('a folder with things of a person in it is refused and stays as it was', () => {
  for (const name of ['thesis.txt', '.hidden', 'errors.txt']) {
    const files = { [`work/${name}`]: 'mine' };
    const programs = { 'age-keygen': MAKES };
    const run = runRestore('key.sh', { sign: false, files, programs });
    assertRed(run, /new or an empty folder/);
    assert.deepEqual(run.calls, []);
    assert.deepEqual(readdirSync(join(run.folder, 'work')), [name]);
    assert.notEqual(mode(run, 'work'), 0o700);
  }
});

test('a new folder gets the sign that lets clean.sh remove it', () => {
  const run = runRestore('key.sh', { sign: false, programs: { 'age-keygen': MAKES } });
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file('work/restore-folder'), '');
});

test('a failing program, or an answer that is no public key: red, nothing to hand out', () => {
  const answers = [TELLTALE, 'echo x > "$2"', `echo '${SECRET}'; echo '${SECRET}' > "$2"`];
  for (const answer of answers) {
    const run = runRestore('key.sh', { programs: { 'age-keygen': answer } });
    assertRed(run, /no key for this run/);
    assert.equal(run.file('work/public/recipient.txt'), undefined);
    assert.doesNotMatch(run.log, /SECRET/);
  }
});

test('without an absolute folder nothing is made', () => {
  for (const WORK of ['', 'work']) {
    const run = runRestore('key.sh', { env: { WORK }, programs: { 'age-keygen': MAKES } });
    assertRed(run, /WORK/);
    assert.deepEqual(run.calls, []);
  }
});
