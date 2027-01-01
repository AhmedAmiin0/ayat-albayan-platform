// load.sh: what stops it, and what the public log may then say.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aDataText } from '../testing/data-text.builder.ts';
import { PROGRAMS, ROWS_TEXT, trial } from '../testing/load-trial.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const LOCAL = { TARGET_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' };

/** psql that fails on the n-th line of the file it was sent, as it says so with SQLSTATE only. */
const failsAt = (line: string): string =>
  PROGRAMS.psql.replace(
    'echo 2',
    `n=$(${line}); echo "psql:$file:$n: ERROR:  23505" >&2
echo 'CONTEXT:  COPY hidden, line 2: "+966500000901"' >&2; exit 3`,
  );
const lineOf = (text: string): string => `grep -nxF '${text}' "$file" | head -1 | cut -d: -f1`;
const endOf = (table: string): string =>
  `awk '/^COPY ${table} /{ on = 1 } on && /^\\\\\\.$/ { print NR; exit }' "$file"`;

const load = (psql: string, more: Record<string, string> = {}, env = {}): RestoreRun =>
  runRestore('load.sh', {
    files: trial(more),
    env: { ...LOCAL, CI: 'true', ...env },
    programs: { ...PROGRAMS, psql },
  });

test('a row the database refuses: SQLSTATE and the table, nothing of the row', () => {
  const run = load(failsAt(endOf('public.students')));
  assertRed(run, /in public\.students \(SQLSTATE 23505, 2 error lines kept out of the log\)/);
});

test('how many rows a table has stays unknown: the line of the error would tell it', () => {
  const logOf = (...ids: readonly string[]): string => {
    const rows = aDataText().table(
      'auth.users',
      'id',
      ids.map((id) => [id]),
    );
    return load(failsAt(endOf('auth.users')), { 'rows.sql': rows.build() }).log;
  };
  const one = logOf('1');
  assert.match(one, /it stopped in auth\.users/);
  assert.equal(logOf('1', '2', '3', '4'), one);
});

test('a person at his own computer is told the line too', () => {
  const run = load(failsAt(endOf('public.students')), {}, { CI: '' });
  assertRed(run, /in public\.students, line \d+ of \S+load\.sql/);
});

test('a table whose name stands in no migration is not named', () => {
  const rows = ROWS_TEXT.replaceAll('public.students', 'public.secret_customer');
  const run = load(failsAt(endOf('public.secret_customer')), { 'rows.sql': rows });
  assertRed(run, /an object that stands in no migration file.*SQLSTATE 23505/);
  assert.doesNotMatch(run.log, /secret_customer/);
});

test('an error outside the rows names no table', () => {
  const before = lineOf('set session_replication_role = replica;');
  const behind = `grep -n setval "$file" | head -1 | cut -d: -f1`;
  for (const line of [before, behind]) {
    const run = load(failsAt(line));
    assertRed(run, /it stopped outside the rows \(SQLSTATE 23505/);
    assert.doesNotMatch(run.log, /public\.|auth\.|migration file|line \d/);
  }
});

test('pg_restore that dies in the middle of the rows: nothing is sent, nothing is emptied', () => {
  const dies = `head -c 700 "$TRIAL/rows.sql"; ${TELLTALE.replaceAll('\n', '; ')}`;
  const run = runRestore('load.sh', {
    files: trial(),
    env: LOCAL,
    programs: { ...PROGRAMS, pg_restore: dies },
  });
  assertRed(run, /rows of the copy cannot be read.*3 error lines/);
  assert.equal(run.file('sent'), undefined);
  const half = PROGRAMS.pg_restore.replace('cat "$TRIAL/extra.sql"', 'echo half; exit 1');
  const later = runRestore('load.sh', {
    files: trial(),
    env: LOCAL,
    programs: { ...PROGRAMS, pg_restore: half },
  });
  assertRed(later, /wa_import cannot be read/);
  assert.equal(later.file('sent'), undefined);
});

test('a database that does not answer stops it before anything is read', () => {
  const run = load(TELLTALE);
  assertRed(run, /does not answer.*3 error lines/);
  assert.ok(run.calls.every((call) => call.startsWith('psql')));
});
