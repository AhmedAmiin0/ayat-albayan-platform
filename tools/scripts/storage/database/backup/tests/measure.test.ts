// Step «Log the database size»: a number for the last job, never a reason to skip the dump.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { assertNothingLeaked, DB_URL, TELLTALE } from '../testing/secrets.ts';

const MB = 1024 * 1024;

const measure = (psql: string): ScriptRun =>
  runScript('measure.sh', { env: { DB_URL, PSQL: 'psql' }, programs: { psql } });

test('the size is logged and handed on in whole MB', () => {
  const rows: [string, string][] = [
    [String(173 * MB), '173'],
    [String(174 * MB - 1), '173'],
    [String(400 * MB), '400'],
  ];
  for (const [bytes, mb] of rows) {
    const run = measure(`echo ${bytes}`);
    assert.equal(run.status, 0, run.log);
    assert.equal(run.log, `database size: ${mb} MB\n`);
    assert.deepEqual(run.outputs, { mb });
  }
});

test('one query, with no settings file of the machine and a limit on the wait', () => {
  const run = measure('[ "$PGCONNECT_TIMEOUT" = 20 ] && echo 1048576');
  assert.deepEqual(run.outputs, { mb: '1' });
  assert.equal(run.calls.length, 1);
  assert.match(run.calls[0] ?? '', /^psql -X -A -t -q .*pg_database_size\(current_database\(\)\)/);
});

test('a size query that hangs is ended, so the dump still gets its turn', () => {
  const programs = { psql: 'echo 1048576', timeout: 'shift; exec "$@"' };
  const run = runScript('measure.sh', { env: { DB_URL, PSQL: 'psql' }, programs });
  assert.match(run.calls[0] ?? '', /^timeout 60 psql /);
  assert.deepEqual(run.outputs, { mb: '1' });
});

test('a failing query warns without the address and leaves the dump to run', () => {
  const run = measure(TELLTALE);
  assert.equal(run.status, 0, run.log);
  assert.match(run.log, /::warning::/);
  assert.deepEqual(run.outputs, { mb: '' });
  assertNothingLeaked(run.log);
});

test('an odd answer is a warning, not a number, and is not repeated', () => {
  for (const answer of [
    "'oops'",
    "''",
    "'-5'",
    "'0'",
    "'12 34'",
    "'12\n34'",
    "'99999999999999999999'",
  ]) {
    const run = measure(`printf '%s\\n' ${answer}`);
    assert.equal(run.status, 0, run.log);
    assert.match(run.log, /^::warning::could not read the database size.*\n$/);
    assert.deepEqual(run.outputs, { mb: '' }, answer);
  }
});
