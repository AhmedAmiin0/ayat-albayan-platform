// One function holds the moment its migration ran. The target ran its migrations today: without the
// moment of the copy every lesson that ended before the restore would be forgotten.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { aContents, RIGHTS, ROWS, SCHEMAS } from '../testing/a-contents.ts';
import { FIXED_TEXT, PROGRAMS, ROWS_TEXT, trial } from '../testing/load-trial.ts';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed } from '../testing/telltale.ts';

const LOCAL = { TARGET_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' };
const load = (more: Record<string, string> = {}, programs = PROGRAMS): RestoreRun =>
  runRestore('load.sh', { files: trial(more), env: LOCAL, programs });
const asked = ({ calls }: RestoreRun): string[] =>
  calls.filter((call) => call.startsWith('pg_restore') && call.includes('fixed.list'));

test('the function comes from the copy, in the session of the rows, and keeps its rights', () => {
  const run = load();
  assert.equal(run.status, 0, run.log);
  const sent = run.file('sent') ?? '';
  // A plain CREATE is refused, and after a DROP its rights and the views on it would be gone.
  const whole = FIXED_TEXT.replace('CREATE FUNCTION', 'CREATE OR REPLACE FUNCTION');
  assert.ok(sent.indexOf(whole) > sent.indexOf(ROWS_TEXT), sent);
  assert.doesNotMatch(sent, /^(?:CREATE|DROP) FUNCTION/m);
  const [call = '', ...more] = asked(run);
  assert.deepEqual(more, []);
  assert.match(call, / --schema-only --no-owner --no-privileges -L \S+fixed\.list /);
  const list = run.file('work/load/fixed.list') ?? '';
  assert.match(list, /^\d+; \d+ \d+ FUNCTION public lesson_outcomes_since\(\) postgres\n$/);
});

test('a copy that is older than the function has none, and that is no fault', () => {
  const run = load({ 'work/contents.txt': aContents(SCHEMAS, ROWS, RIGHTS) });
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(asked(run), []);
});

test('when it cannot be read nothing is loaded', () => {
  const half = PROGRAMS.pg_restore.replace('cat "$TRIAL/fixed.sql"', 'echo half; exit 1');
  const run = load({}, { ...PROGRAMS, pg_restore: half });
  assertRed(run, /the moment .* cannot be read/);
  assert.equal(run.file('sent'), undefined);
});

const MIGRATIONS = new URL('../../../../../../packages/db/supabase/migrations/', import.meta.url);
const RUNS_NOW =
  /\b(?:now|clock_timestamp|(?:statement|transaction)_timestamp|random|gen_random_uuid|nextval)\s*\(|\bcurrent_(?:timestamp|date|time)\b/i;

test('no other migration writes a value of the moment into what it makes', () => {
  const blocks = readdirSync(MIGRATIONS)
    .filter((name) => name.endsWith('.sql'))
    .map((name) => readFileSync(new URL(name, MIGRATIONS), 'utf8').replaceAll(/--.*$/gm, ''))
    .flatMap((sql) =>
      [...sql.matchAll(/^do (\$\w*\$)([^]*?)\1/gim)].map(([, , body = '']) => body),
    );
  assert.ok(blocks.length > 30, 'the blocks of the migrations are not found');
  const fixed = blocks.filter((body) => /\bexecute\b/i.test(body) && RUNS_NOW.test(body));
  const makes = fixed.map((body) => /\bcreate (?:or replace )?(\w+ [\w.]+)/i.exec(body)?.[1]);
  assert.deepEqual(makes, ['function public.lesson_outcomes_since']);
});
