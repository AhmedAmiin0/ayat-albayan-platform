// load.sh: the rows of the copy into the empty tables, all of them or none.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aContents, RIGHTS, ROWS, SCHEMAS } from '../testing/a-contents.ts';
import { aTarget, EXTRA_RIGHTS, EXTRA_TEXT, PROGRAMS } from '../testing/load-trial.ts';
import { ROWS_TEXT, trial } from '../testing/load-trial.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertNothingTold } from '../testing/telltale.ts';

const LOCAL = { TARGET_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' };
const load = (more: Record<string, string> = {}, env: Record<string, string> = LOCAL): RestoreRun =>
  runRestore('load.sh', { files: trial(more), env, programs: PROGRAMS });

/** What stands after `<id>; <oid> <oid> ` in a list that was handed to pg_restore. */
const listed = (run: RestoreRun, name: string): string[] =>
  (run.file(`work/load/${name}.list`) ?? '')
    .split('\n')
    .filter(Boolean)
    .map((line) => line.replace(/^\d+; \d+ \d+ /, ''));
const sessions = (run: RestoreRun): string[] =>
  run.calls.filter((call) => call.includes('--single-transaction'));

test('in one session: first the triggers off, then the tables empty, then the rows', () => {
  const run = load();
  assert.equal(run.status, 0, run.log);
  assert.equal(sessions(run).length, 1);
  assert.match(sessions(run)[0] ?? '', /ON_ERROR_STOP=1/);
  const sent = run.file('sent') ?? '';
  const places = ['set session_replication_role = replica;', 'truncate table', ROWS_TEXT].map(
    (text) => sent.indexOf(text),
  );
  assert.ok(!places.includes(-1), sent.slice(0, 2000));
  assert.deepEqual(
    places,
    places.toSorted((a, b) => a - b),
  );
  assert.equal(places[0], 0);
});

test('three lists stay out of the rows, everything else of both schemas is in', () => {
  const run = load();
  assert.deepEqual(listed(run, 'rows'), [
    'TABLE DATA auth users supabase_auth_admin',
    'TABLE DATA public students postgres',
    'SEQUENCE SET public students_code_seq postgres',
  ]);
  const call = run.calls.find((one) => one.includes('rows.list')) ?? '';
  assert.match(call, /--data-only --no-owner --no-privileges -L \S+rows\.list -f - \S+copy\.dump$/);
});

test('the schema no migration makes comes whole, with its rights, after the public rows', () => {
  const run = load();
  assert.deepEqual(listed(run, 'extra'), [
    'SCHEMA - wa_import postgres',
    'FUNCTION wa_import ingest(jsonb) postgres',
    'TABLE wa_import dict postgres',
    'TABLE DATA wa_import dict postgres',
  ]);
  assert.deepEqual(listed(run, 'extra-rights'), [
    'ACL - SCHEMA wa_import postgres',
    'ACL wa_import FUNCTION ingest(jsonb) postgres',
  ]);
  for (const list of ['extra.list', 'extra-rights.list']) {
    const call = run.calls.find((one) => one.includes(list)) ?? 'no call';
    assert.doesNotMatch(call, /no call|--no-privileges|--data-only/);
  }
  assert.ok((run.file('sent') ?? '').endsWith(EXTRA_TEXT + EXTRA_RIGHTS));
  assert.match(sessions(run)[0] ?? '', / schemas=public,auth /);
});

test('its rights of a role that this database does not have would stop the load: left out', () => {
  const rights = [
    'GRANT USAGE ON SCHEMA wa_import TO service_role;',
    'GRANT USAGE ON SCHEMA wa_import TO a_reader;',
    'GRANT SELECT ON TABLE wa_import.dict TO "odd-reader" WITH GRANT OPTION;',
    'REVOKE ALL ON FUNCTION wa_import.ingest(jsonb) FROM PUBLIC;',
    'GRANT SELECT ON TABLE wa_import.dict TO PUBLIC;',
    'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA wa_import GRANT ALL ON TABLES TO a_reader;',
  ];
  const run = load({ 'extra-rights.sql': `${rights.join('\n')}\n` });
  assert.equal(run.status, 0, run.log);
  const kept = [rights[0], rights[3], rights[4]].join('\n');
  assert.ok((run.file('sent') ?? '').endsWith(`${EXTRA_TEXT}${kept}\n`));
  assert.ok(listed(run, 'extra-rights').every((line) => line.startsWith('ACL ')));
  assert.deepEqual(listed(run, 'extra-rights').length, 2);
});

test('a second time only its rows are changed: the schema stands already', () => {
  const run = load(aTarget({ extra: 't' }));
  assert.equal(run.status, 0, run.log);
  assert.ok(listed(run, 'rows').includes('TABLE DATA wa_import dict postgres'));
  assert.match(sessions(run)[0] ?? '', / schemas=public,auth,wa_import /);
  assert.equal(
    run.calls.some((call) => call.includes('extra.list')),
    false,
  );
});

test('a copy without that schema leaves one that stands in the target alone', () => {
  const run = load({
    'work/contents.txt': aContents(SCHEMAS, ROWS, RIGHTS),
    ...aTarget({ extra: 't' }),
  });
  assert.equal(run.status, 0, run.log);
  assert.match(sessions(run)[0] ?? '', / schemas=public,auth /);
  assert.equal(
    run.calls.some((call) => call.includes('extra.list')),
    false,
  );
});

test('the database is told to keep its words short: a SQLSTATE, no row, no address', () => {
  const psql = load().calls.filter((call) => call.startsWith('psql'));
  assert.ok(psql.length > 0);
  for (const call of psql) {
    assert.match(call, / -v ON_ERROR_STOP=1 -v VERBOSITY=sqlstate -v SHOW_CONTEXT=never /);
    // A person's own settings file could undo all of it.
    assert.match(call, / -X /);
  }
});

test('the log gets one total, no answer of the database, and the opened rows are gone', () => {
  const run = load();
  assert.equal(run.log, 'the rows of 3 tables are loaded\n');
  assert.equal(run.file('work/load/load.sql'), undefined);
  assertNothingTold(run);
});
