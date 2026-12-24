// start.sh: a database at the very migrations of the copy, with sign-in tables that fit its logins.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { KNOWN, NEWER, PROGRAMS, trial } from '../testing/start-trial.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const CI: Record<string, string> = { CI: 'true' };
/** What stands in the newer file before and after. */
const SAME = `-- ${NEWER}`;
const LOCAL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

const start = (files: Record<string, string>, more = {}, env = CI): RestoreRun =>
  runRestore('start.sh', { files, env, programs: { ...PROGRAMS, ...more } });

const supabase = (run: RestoreRun): string[] =>
  run.calls
    .filter((call) => call.startsWith('pnpm'))
    .map((call) => call.split(' supabase ')[1] ?? '');

test('newer migrations are set aside before the start and stay aside', () => {
  const run = start(trial([NEWER]));
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file('seen'), KNOWN.map((name) => `${name}\n`).join(''));
  assert.equal(run.file(`work/aside/${NEWER}`), SAME);
  assert.equal(run.file(`migrations/${NEWER}`), undefined);
  assert.match(run.log, /1 newer migration files stand in .*\/work\/aside until clean\.sh/);
});

test('it asks for the pinned sign-in version and starts the database only', () => {
  const run = start(trial([]));
  assert.equal(run.status, 0, run.log);
  assert.match(run.file('pin') ?? '', /^v\d+\.\d+\.\d+$/);
  assert.equal(run.file('state'), 'docker.io 0022 none\n');
  assert.equal(run.file('quiet'), '1\n');
  assert.deepEqual(supabase(run), ['db start --network-id db-restore']);
  assert.ok(run.calls.some((call) => call.startsWith('pnpm --filter @ab/db exec supabase ')));
  assert.ok(run.calls.some((call) => call.startsWith('psql ') && call.includes(LOCAL)));
});

test('the rows will stand open there, so only this computer may reach the database', () => {
  const run = start(trial([]));
  const docker = (one: RestoreRun, word: string): string[] =>
    one.calls.filter((call) => call.startsWith(`docker ${word}`));
  assert.deepEqual(docker(run, 'network create'), [
    'docker network create --opt com.docker.network.bridge.host_binding_ipv4=127.0.0.1 db-restore',
  ]);
  assert.deepEqual(docker(start(trial([], { network: '' })), 'network create'), []);
  assert.doesNotMatch(run.log, /other computers/);
  const open = ['0.0.0.0:54322->5432/tcp, [::]:54322->5432/tcp', '', '127.0.0.1:5432->5432/tcp'];
  for (const ports of open) {
    const docker = `case "$1" in ps) echo '${ports}' ;; esac`;
    const other = start(trial([]), { docker });
    assert.equal(other.status, 0, other.log);
    assert.match(other.log, /^::warning::other computers near this one may reach .* 54322/m);
  }
  assertRed(start(trial([]), { docker: TELLTALE }), /local database does not start.*3 error lines/);
});

test('the plan is made from the copy and from the files of the checkout', () => {
  const run = start(trial([]));
  assert.deepEqual((run.file('work/plan/files.txt') ?? '').trim().split('\n').toSorted(), [
    ...KNOWN,
    NEWER,
  ]);
  assert.match(run.file('work/plan/applied.txt') ?? '', /COPY supabase_migrations\./);
  const planned = run.calls.find((call) => call.startsWith('node ')) ?? '';
  assert.match(planned, /^node storage\/database\/restore\/plan\/cli\.ts \/.*\/work\/plan$/);
  assert.match(run.file('planned.in') ?? '', /tools\/scripts\n$/);
});

test("a person's checkout is not changed without his word", () => {
  const run = start(trial([NEWER]), {}, { CI: '' });
  assertRed(run, /1 migration files are newer than this copy.*ALLOW_MOVE=1/);
  assert.equal(run.file(`migrations/${NEWER}`), SAME);
  assert.deepEqual(supabase(run), []);
  const told = start(trial([NEWER]), {}, { CI: '', ALLOW_MOVE: '1' });
  assert.equal(told.status, 0, told.log);
  assert.equal(told.file(`migrations/${NEWER}`), undefined);
});

test('a plan that stops, or that names something else than a migration, moves nothing', () => {
  const stops = start(trial([NEWER]), { node: 'echo "::error::the copy knows more"; exit 1' });
  assert.equal(stops.status, 1);
  assert.match(stops.log, /::error::the copy knows more\n$/);
  assert.equal(stops.file(`migrations/${NEWER}`), SAME);
  const odd = start(trial([NEWER, '../work/copy.dump']));
  assertRed(odd, /plan/);
  assert.equal(odd.file(`migrations/${NEWER}`), SAME);
  assert.equal(odd.file('work/copy.dump'), 'PGDMP');
});

test('a list of migrations that cannot be read stops before anything moves', () => {
  const run = start(trial([NEWER]), { pg_restore: TELLTALE });
  assertRed(run, /list of migrations.*3 error lines/);
  assert.equal(run.file(`migrations/${NEWER}`), SAME);
});
