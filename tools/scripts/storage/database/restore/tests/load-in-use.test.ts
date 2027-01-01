// load.sh: a database that somebody works with is never emptied. The number of logins cannot tell
// it from a new project that was filled from its copy, and the word REPLACE of the project before
// may still stand in the same shell.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { aTarget, PROGRAMS, trial } from '../testing/load-trial.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed } from '../testing/telltale.ts';

const LOCAL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const SQL = readFileSync(new URL('../sql/target.sql', import.meta.url), 'utf8');
const FULL = { logins: '412', empty: 'f' };

const load = (target: Record<string, string>, env = {}, more = {}): RestoreRun =>
  runRestore('load.sh', {
    files: { ...trial(aTarget({ ...FULL, ...target })), ...more },
    env: { REPLACE: '412', ...env },
    programs: PROGRAMS,
  });
function assertKept(run: RestoreRun, sentence: RegExp): void {
  assertRed(run, sentence);
  assert.equal(run.file('sent'), undefined);
}

test('the number of logins opens a database that nobody works with', () => {
  const run = load({});
  assert.equal(run.status, 0, run.log);
});

test('a worker that runs, or rows younger than the copy, keep it shut whatever REPLACE says', () => {
  assertKept(load({ worker: 't' }), /a worker runs on this database/);
  assertKept(load({ younger: 't' }), /younger than this copy/);
  assertKept(load({ worker: 't', logins: '0', empty: 't' }), /a worker runs/);
});

test('a person is told which database it is, the public log is not', () => {
  for (const [target, REPLACE] of [
    [{ worker: 't' }, '412'],
    [{ younger: 't' }, '412'],
    [{}, ''],
  ] as const) {
    assertKept(load(target, { REPLACE }), /postgres\.invented at host\.invalid/);
    const open = load(target, { REPLACE, CI: 'true' });
    assertKept(open, /this database/);
    assert.doesNotMatch(open.log, /invented|host\.invalid|412/);
  }
});

test('an answer that is no yes and no no keeps it shut', () => {
  for (const what of ['worker', 'younger', 'empty', 'extra'])
    for (const answer of ['', 'hidden'])
      assertKept(load({ [what]: answer }), /does not say what it holds/);
});

test('the local database is the one that a restore is tried in', () => {
  const run = load({ worker: 't', younger: 't' }, { TARGET_URL: LOCAL });
  assert.equal(run.status, 0, run.log);
});

test('a sign is left for clean.sh only when the rows go into the local database', () => {
  const env = { TARGET_URL: LOCAL };
  const failed = { psql: PROGRAMS.psql.replace('echo 2', 'exit 3') };
  const red = runRestore('load.sh', { files: trial(), env, programs: { ...PROGRAMS, ...failed } });
  assert.equal(red.status, 1);
  assert.equal(red.file('work/rows-are-local'), '');
  assert.equal(load({}, env).file('work/rows-are-local'), '');
  assert.equal(load({}).file('work/rows-are-local'), undefined);
});

test('younger is measured from the time in the name of the copy', () => {
  const asks = load({}).calls.find((call) => call.includes('target.sql')) ?? '';
  assert.match(asks, / -v copied_at=2026-12-18T02:17:00Z /);
  for (const text of ['', 'yesterday\n'])
    assertKept(load({}, {}, { 'work/copied-at.txt': text }), /when this copy was made/);
});

test('the question looks at a lease that still runs and is not the lock of sending-off.sql', () => {
  assert.match(SQL, /expires_at > clock_timestamp\(\)/);
  const [, lock = ''] =
    /'([0-9a-f]{8}-0000-0000-0000-[0-9a-f]{12})'/.exec(
      readFileSync(new URL('../sql/sending-off.sql', import.meta.url), 'utf8'),
    ) ?? [];
  assert.ok(lock !== '' && SQL.includes(`holder <> '${lock}'`));
  for (const made of ['public.audit_log where at', 'public.messages where created_at'])
    assert.ok(SQL.includes(`${made} > `), made);
  for (const table of ['auth.users', 'public.students', 'public.messages'])
    assert.ok(SQL.includes(`not exists (select from ${table})`), table);
});
