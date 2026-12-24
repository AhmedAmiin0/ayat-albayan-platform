// open.sh: the file of one night, checked, opened into the closed folder and looked through.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { aContents, RIGHTS, ROWS, SCHEMAS, WHOLE } from '../testing/a-contents.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertNothingTold, assertRed, TELLTALE } from '../testing/telltale.ts';

const NAME = 'ayat-db-2026-12-18T0217Z.dump.age';
const LOCKED = 'locked bytes';
const sumOf = (content: string, name = NAME): string =>
  `${createHash('sha256').update(content).digest('hex')}  ${name}\n`;
const COPY = { [`copy/${NAME}`]: LOCKED, [`copy/${NAME}.sha256`]: sumOf(LOCKED) };

// age writes to the file after -o; the last word is the locked file.
const AGE = 'while [ "$1" != -o ]; do shift; done; echo "PGDMP opened" > "$2"';

const open = (contents: string, more = {}): RestoreRun =>
  runRestore('open.sh', {
    files: { ...COPY, 'list.txt': contents, 'work/key.txt': 'the key' },
    programs: { age: AGE, pg_restore: 'cat "$TRIAL/list.txt"', ...more },
  });

test('the copy is opened with the key of this run, and its list of contents is written', () => {
  const run = open(WHOLE);
  assert.equal(run.status, 0, run.log);
  const at = (path: string): string => join(run.folder, path);
  assert.deepEqual(run.calls, [
    `age -d -i ${at('work/key.txt')} -o ${at('work/copy.dump')} ${at(`copy/${NAME}`)}`,
    `pg_restore -l ${at('work/copy.dump')}`,
  ]);
  assert.equal(run.file('work/copy.dump'), 'PGDMP opened\n');
  assert.equal(run.file('work/contents.txt'), WHOLE);
  // load.sh looks for rows that are younger than this.
  assert.equal(run.file('work/copied-at.txt'), '2026-12-18T02:17:00Z\n');
  assert.equal(statSync(at('work/copy.dump')).mode & 0o077, 0);
  assert.match(run.log, /ayat-db-2026-12-18T0217Z is open: 20 entries\n$/);
});

test('a person opens it with a key of his own', () => {
  const run = runRestore('open.sh', {
    env: { KEY: '/keys/own.txt' },
    files: { ...COPY, 'list.txt': WHOLE },
    programs: { age: AGE, pg_restore: 'cat "$TRIAL/list.txt"' },
  });
  assert.equal(run.status, 0, run.log);
  assert.match(run.calls[0] ?? '', /^age -d -i \/keys\/own\.txt /);
});

test('a key that would go away with the folder is refused before it is used', () => {
  for (const KEY of ['work/own.txt', 'work/key.txt', 'copy/../work/deep/own.txt']) {
    const files = { ...COPY, 'work/own.txt': 'the only key' };
    const run = runRestore('open.sh', { keyIn: KEY, files });
    assertRed(run, /KEY.*outside/);
    assert.deepEqual(run.calls, []);
  }
});

test('without the list of migrations, the logins or every right it stops and says which', () => {
  const without = (rows: readonly string[], word: RegExp): string[] =>
    rows.filter((entry) => !word.test(entry));
  const rows: [string, RegExp][] = [
    [aContents(SCHEMAS, without(ROWS, /supabase_migrations/), RIGHTS), /list of migrations/],
    [aContents(SCHEMAS, without(ROWS, /auth users/), RIGHTS), /logins/],
    [aContents(SCHEMAS, ROWS), /rights/],
    [aContents(SCHEMAS, ROWS, ['TABLE public ACL postgres']), /rights/],
  ];
  for (const [contents, sentence] of rows) assertRed(open(contents), sentence);
});

test('a copy without the schema that no migration makes is a warning, not a stop', () => {
  const run = open(aContents(SCHEMAS, ROWS, RIGHTS));
  assert.equal(run.status, 0, run.log);
  assert.match(run.log, /^::warning::.*wa_import/m);
  assert.doesNotMatch(open(WHOLE).log, /::warning::/);
});

test('no copy, two copies, no checksum or a wrong one: red before anything is opened', () => {
  const other = 'ayat-db-2026-12-19T0217Z.dump.age';
  const rows: [Record<string, string>, RegExp][] = [
    [{}, /exactly one/],
    [{ ...COPY, [`copy/${other}`]: LOCKED }, /exactly one/],
    [{ 'copy/odd طالب.dump.age': LOCKED }, /exactly one/],
    [{ [`copy/${NAME}`]: LOCKED }, /checksum/],
    [{ ...COPY, [`copy/${NAME}`]: `${LOCKED}!` }, /checksum/],
    [{ ...COPY, [`copy/${NAME}.sha256`]: sumOf(LOCKED, other) }, /checksum/],
    [{ ...COPY, [`copy/${NAME}.sha256`]: '' }, /checksum/],
  ];
  for (const [files, sentence] of rows) {
    const run = runRestore('open.sh', { files });
    assertRed(run, sentence);
    assert.deepEqual(run.calls, []);
  }
});

test('the words of age and pg_restore stay out of the log, also when they succeed', () => {
  assertRed(open(WHOLE, { age: TELLTALE }), /does not open.*6 error lines/);
  assertRed(open(WHOLE, { pg_restore: TELLTALE }), /cannot be read.*3 error lines/);
  const chatty = TELLTALE.replace('exit 1', 'cat "$TRIAL/list.txt"');
  assertNothingTold(open(WHOLE, { pg_restore: chatty }));
});
