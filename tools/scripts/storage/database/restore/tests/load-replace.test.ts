// load.sh empties the tables before it fills them: a database that is not the local one and holds
// something is emptied only for a person who names the exact number of logins it holds now.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aTarget, PROGRAMS, trial } from '../testing/load-trial.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertNothingTold, assertRed } from '../testing/telltale.ts';

const LOCAL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

const FULL = { logins: '12', empty: 'f' };
const load = (env: Record<string, string>, target: Record<string, string> = FULL): RestoreRun =>
  runRestore('load.sh', { files: trial(aTarget(target)), env, programs: PROGRAMS });

function assertKept(run: RestoreRun, sentence: RegExp): void {
  assertRed(run, sentence);
  assert.equal(run.file('sent'), undefined);
}

test('without the word of a person nothing is emptied', () => {
  assertKept(load({}), /not the local one and not empty.*REPLACE/);
  assertKept(load({ REPLACE: '' }), /not empty/);
});

test('the word must be the number of logins it holds now', () => {
  for (const REPLACE of ['1', '11', '012', '12 ', 'yes', '.*'])
    assertKept(load({ REPLACE }), /not empty/);
  const run = load({ REPLACE: '12' });
  assert.equal(run.status, 0, run.log);
});

test('the number is told to a person at his own computer, never to a public log', () => {
  assertKept(load({}), /REPLACE=12\b/);
  const open = load({ CI: 'true' });
  assertKept(open, /REPLACE=<the number of its logins>/);
  assert.doesNotMatch(open.log, /12/);
});

test('an answer that is no number stops it, whatever REPLACE says', () => {
  for (const REPLACE of ['', 'hidden'])
    for (const logins of ['', 'hidden'])
      assertKept(load({ REPLACE }, { ...FULL, logins }), /does not say what it holds/);
});

test('a database without logins that holds other rows is not empty', () => {
  assertKept(load({}, { logins: '0', empty: 'f' }), /not empty.*REPLACE=0\b/);
});

test('the local database, and one that holds nothing, need no word', () => {
  for (const run of [load({ TARGET_URL: LOCAL }), load({}, {})]) {
    assert.equal(run.status, 0, run.log);
    assertNothingTold(run);
  }
});

test('local is only the address that start.sh makes, not one that looks like it', () => {
  for (const TARGET_URL of [
    'postgresql://postgres:postgres@127.0.0.1:6543/postgres',
    'postgresql://postgres:other@127.0.0.1:54322/postgres',
    `${LOCAL}?host=db.example.com`,
    'postgresql://person.ref:x@127.0.0.1:1/@db.example.com:5432/postgres',
  ])
    assertKept(load({ TARGET_URL }), /not the local one/);
});
