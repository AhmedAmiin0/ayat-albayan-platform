// Step «Check the fetched file»: a later start hands on the same file or stops; it never dumps.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NAME, theDump } from '../testing/a-copy.ts';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { assertNothingLeaked, TELLTALE } from '../testing/secrets.ts';

const FILE = `backup/${NAME}.dump.age`;
const SUM = `${FILE}.sha256`;

const check = (files: Record<string, string>, programs = {}): ScriptRun =>
  runScript('fetched.sh', { files, programs });

function assertRefused(run: ScriptRun, reason: RegExp): void {
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, /^::error::.*docs\/backups\.md.*\n$/);
  assert.match(run.log, reason);
  assert.deepEqual([run.outputs, run.calls], [{}, []]);
}

test('one dump with a right checksum: its name is handed on, the files stay as they came', () => {
  const run = check(theDump());
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(run.outputs, { name: NAME });
  assert.deepEqual(run.files, theDump());
});

test('nothing fetched, a file missing, two dumps or a file too many: red', () => {
  const { [FILE]: dump = '', [SUM]: sum = '' } = theDump();
  const rows: Record<string, string>[] = [
    {},
    { [FILE]: dump },
    { [SUM]: sum },
    { [FILE]: dump, 'backup/notes.txt': sum },
    { [`${FILE}.old`]: dump, [`${FILE}.old.sha256`]: sum },
    { ...theDump(), ...theDump('ayat-db-2026-12-19T0217Z') },
    { ...theDump(), 'backup/notes.txt': 'x' },
    { ...theDump(), 'backup/.hidden': 'x' },
  ];
  for (const files of rows) assertRefused(check(files), /one dump and its checksum/);
});

test('a name that is not the name of a nightly copy: red, and the name is not repeated', () => {
  for (const name of ['ayat-db-', 'ayat-db-x\non=true', 'ayat-db-2026-12-18T0217Z-2', 'other']) {
    const run = check(theDump(name));
    assertRefused(run, /one dump and its checksum/);
    assert.ok(!run.log.includes(name));
  }
});

test('a damaged file, an empty checksum or the checksum of another file: red', () => {
  const { [FILE]: dump = '', [SUM]: sum = '' } = theDump();
  const rows: Record<string, string>[] = [
    { [FILE]: `${dump}!`, [SUM]: sum },
    { [FILE]: '', [SUM]: sum },
    { [FILE]: dump, [SUM]: '' },
    { [FILE]: dump, [SUM]: sum.replace(NAME, 'other') },
  ];
  for (const files of rows) assertRefused(check(files), /checksum does not fit/);
});

test('a failing checksum program is red, and its words stay out of the log', () => {
  const run = check(theDump(), { sha256sum: TELLTALE });
  assert.equal(run.status, 1);
  assert.match(run.log, /^::error::.*checksum does not fit/);
  assert.deepEqual(run.outputs, {});
  assertNothingLeaked(run.log);
});
