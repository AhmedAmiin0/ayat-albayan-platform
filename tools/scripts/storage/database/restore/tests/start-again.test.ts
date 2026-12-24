// start.sh: a start that fails, and a database that came up with older sign-in tables.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aDataText } from '../testing/data-text.builder.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { NEWER, PROGRAMS, trial } from '../testing/start-trial.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const start = (files: Record<string, string>, more = {}, env = { CI: 'true' }): RestoreRun =>
  runRestore('start.sh', { files, env, programs: { ...PROGRAMS, ...more } });
const supabase = (run: RestoreRun): string[] =>
  run.calls
    .filter((call) => call.startsWith('pnpm'))
    .map((call) => call.split(' supabase ')[1] ?? '');

const START = 'db start --network-id db-restore';
const ONE_LINE = TELLTALE.replaceAll('\n', '; ');
const failsTimes = (times: number): string => `echo x >> "$TRIAL/starts"
case "$*" in *" stop "*) exit 0 ;; esac
[ "$(grep -c x "$TRIAL/starts")" -gt ${times} ] || { ${ONE_LINE}; }`;

/** psql that dies at one question and answers the others. */
const failsAsked = (word: string): string =>
  `case "$*" in *${word}*) ${ONE_LINE} ;; esac\n${PROGRAMS.psql}`;

test('one start may fail: what is left of it goes, and it is tried once more', () => {
  const run = start(trial([]), { pnpm: failsTimes(1) });
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(supabase(run), [START, 'stop --no-backup', START]);
});

test('two failed starts are red, and the words of the program stay out', () => {
  const run = start(trial([]), { pnpm: failsTimes(9) });
  assertRed(run, /local database does not start/);
  assert.deepEqual(supabase(run), [START, 'stop --no-backup', START]);
});

test('the local database of a person is not thrown away for a second try', () => {
  const run = start(trial([]), { pnpm: failsTimes(9) }, { CI: '' });
  assertRed(run, /local database does not start/);
  assert.deepEqual(supabase(run), [START]);
});

test('sign-in tables older than those of the copy are red with the way out', () => {
  const run = start(trial([], { 'local.txt': '20261113120000\n' }));
  assertRed(run, /the sign-in tables are older than the copy: raise AUTH_VERSION in start\.sh/);
});

test('sign-in tables newer than those of the copy fit, and a person knows what that may show', () => {
  const run = start(trial([]));
  assert.equal(run.status, 0, run.log);
  assert.match(run.log, /^::warning::the sign-in tables here are 1 steps newer .*«other columns»/m);
  const same = start(trial([], { 'local.txt': '20261116120000\n20261113120000\n' }));
  assert.equal(same.status, 0, same.log);
  assert.doesNotMatch(same.log, /::warning::/);
});

test('a database that ran already, at other migrations than the copy, is red', () => {
  const more = '20261001000100\n20261218000300\n20261222000100\n';
  for (const ran of [more, '20261001000100\n', '']) {
    const run = start(trial([NEWER], { 'ran.txt': ran }));
    assertRed(run, /other migrations than the copy.*supabase stop --no-backup/);
  }
  const silent = { psql: failsAsked('supabase_migrations') };
  assertRed(start(trial([NEWER]), silent), /does not tell its migrations.*3 error lines/);
});

test('sign-in levels of the copy that end in the middle are red', () => {
  const half = PROGRAMS.pg_restore.replace('auth.sql"', `auth.sql"; ${ONE_LINE}`);
  const run = start(trial([]), { pg_restore: half });
  assertRed(run, /the copy does not tell its sign-in level.*3 error lines/);
});

test('a copy or a database that does not tell its sign-in level is red', () => {
  const none = aDataText().table('auth.schema_migrations', 'version', []).build();
  assertRed(start(trial([], { 'auth.sql': none })), /sign-in level/);
  const silent = { psql: failsAsked('auth.schema_migrations') };
  assertRed(start(trial([]), silent), /sign-in level.*3 error lines/);
});
