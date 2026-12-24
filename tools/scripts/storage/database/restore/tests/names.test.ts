// names.sh: opens the list that the job with the database's address wrote for this run alone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const NAMES = 'google:refresh_token\nintegration:WA_VERIFY_TOKEN\n';
const FILE = 'got/ayat-db-2026-12-20T0217Z.names.age';
const GOT = { [FILE]: NAMES, 'work/key.txt': 'AGE-SECRET-KEY-1INVENTED\n' };
/** age -d -i <key> -o <file> <locked>, with a lock that is none. */
const OPENS = '[ "$1 $2 $4" = "-d -i -o" ] && [ -s "$3" ] && cat "$6" > "$5"';

const names = (files: Record<string, string>, age = OPENS): RestoreRun =>
  runRestore('names.sh', {
    files,
    env: { LOCKED: 'got', AGE_RECIPIENT: '' },
    programs: { age },
  });

test('the list lies open in the closed folder, where needs.sh finds it', () => {
  const run = names(GOT);
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file('work/names.txt'), NAMES);
  assert.equal(run.calls.length, 1);
  assert.match(run.calls[0] ?? '', /^age -d -i \S+\/work\/key\.txt -o \S+\/work\/names\.txt got\//);
});

const VAULT = 'got/ayat-db-2026-12-20T0217Z.vault.age';
const KEYS = [
  { id: 1, name: 'google:refresh_token', description: 'd', secret: 's3cret-pass' },
  { id: 2, name: null, description: '', secret: 'hidden' },
  { id: 3, name: 'integration:WA_VERIFY_TOKEN', description: null, secret: 'x\ny' },
];
/** age -d -i <key> <locked>, with a lock that is none. */
const SHOWS = '[ "$# $1 $2" = "4 -d -i" ] && [ -s "$3" ] && cat "$4"';
const vault = (text: string, more: Record<string, string> = {}, age = SHOWS): RestoreRun =>
  runRestore('names.sh', {
    files: { 'mine.key': 'AGE-SECRET-KEY-1INVENTED\n', [VAULT]: text, ...more },
    env: { LOCKED: 'got' },
    keyIn: 'mine.key',
    programs: { age },
  });

test("the owner's own file of the saved keys gives the names too, and no value is written", () => {
  const more = { 'got/n.dump.age': 'x', 'got/n.dump.age.sha256': 'x', [`${VAULT}.sha256`]: 'x' };
  const run = vault(JSON.stringify(KEYS), more);
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file('work/names.txt'), NAMES);
  assert.match(run.calls[0] ?? '', /^age -d -i \S+\/mine\.key got\/\S+\.vault\.age$/);
  assert.doesNotMatch(run.log + (run.file('work/errors.txt') ?? ''), /s3cret-pass|hidden/);
});

test("the owner's file with a wrong key, without a key, or with no JSON in it is red", () => {
  assertRed(vault('[]', {}, TELLTALE), /this key does not open the names .*error lines/);
  assertRed(vault('s3cret-pass'), /this key does not open the names .*error lines/);
  const run = runRestore('names.sh', { files: { [VAULT]: '[]' }, env: { LOCKED: 'got' } });
  assertRed(run, /KEY must be the file that opens the saved keys/);
  assertRed(vault('[]', { [FILE]: NAMES }), /exactly one list of the names of the saved keys/);
});

test('no name is told: one can carry the id of a number', () => {
  assert.doesNotMatch(names(GOT).log, /refresh_token|WA_VERIFY/);
});

test('no file, or more than one: red before anything is opened', () => {
  const { [FILE]: _, ...none } = GOT;
  for (const files of [none, { ...GOT, 'got/other.names.age': NAMES }]) {
    const run = names(files);
    assertRed(run, /exactly one list of the names of the saved keys/);
    assert.deepEqual([run.calls, run.file('work/names.txt')], [[], undefined]);
  }
});

test('a list that this key does not open is red, without the words of age', () => {
  assertRed(names(GOT, TELLTALE), /this key does not open the names .*6 error lines/);
});

test('an empty list is red: needs.sh would call every key missing', () => {
  assertRed(names({ ...GOT, [FILE]: '' }), /the list of the names of the saved keys is empty/);
});
