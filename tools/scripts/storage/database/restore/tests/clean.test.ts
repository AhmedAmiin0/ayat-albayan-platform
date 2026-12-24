// clean.sh: nothing that was opened stays on the machine, whatever went wrong before it or in it.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreInput, RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const CONFIG = new URL('../../../../../../packages/db/supabase/config.toml', import.meta.url);
const STOP = 'pnpm --filter @ab/db exec supabase stop --no-backup';
const NETWORK = 'docker network rm db-restore';
const OPENED = {
  'work/restore-folder': '',
  'work/errors.txt': '',
  'work/copy.dump': 'PGDMP',
  'work/load/load.sql': 'COPY',
  'work/key.txt': 'key',
};
// The rows of the folder can be read by anybody at once, so they do not wait for docker.
const pnpm = `[ -e "$TRIAL/work" ] || echo first > "$TRIAL/folder"
echo "\${SUPABASE_TELEMETRY_DISABLED-}" > "$TRIAL/quiet"`;

const clean = ({ env, files, programs }: RestoreInput = {}): RestoreRun =>
  runRestore('clean.sh', {
    env: { CI: 'true', ...env },
    files: { ...OPENED, ...files },
    programs: { pnpm, docker: '', ...programs },
  });
const isGone = (run: RestoreRun): boolean =>
  Object.keys(OPENED).every((path) => run.file(path) === undefined);

test('the opened copy goes first, then the database with its volume', () => {
  const run = clean();
  assert.equal(run.status, 0, run.log);
  assert.ok(isGone(run));
  assert.equal(run.file('folder'), 'first\n');
  assert.equal(run.file('quiet'), '1\n');
  assert.deepEqual(run.calls, [STOP, NETWORK]);
});

test('when supabase cannot stop, the container and the volume go by their name', () => {
  const run = clean({ programs: { pnpm: TELLTALE } });
  assert.equal(run.status, 0, run.log);
  const [, project = ''] = /^project_id = "([\w-]+)"$/m.exec(readFileSync(CONFIG, 'utf8')) ?? [];
  const name = `supabase_db_${project}`;
  assert.deepEqual(run.calls.slice(1), [
    `docker rm --force --volumes ${name}`,
    `docker volume rm --force ${name}`,
    NETWORK,
  ]);
  assert.ok(project !== '' && isGone(run));
});

test('a network that is not there, or is used by something else, is no fault', () => {
  const run = clean({ programs: { docker: TELLTALE } });
  assert.deepEqual([run.status, run.log, run.calls], [0, '', [STOP, NETWORK]]);
});

test('a database that will not go is red, and the opened copy is gone all the same', () => {
  const run = clean({ programs: { pnpm: TELLTALE, docker: TELLTALE } });
  assertRed(run, /the local database with the restored rows is still there/);
  assert.ok(isGone(run));
});

test('no folder, the whole disk, a home or the checkout: left alone, the database goes', () => {
  // Stand-ins for rm and mv: a mistake in the script must not reach this machine.
  const programs = { rm: '', mv: '' };
  const checkout = new URL('../../../../../..', import.meta.url).pathname;
  for (const WORK of [
    '',
    'work',
    '/',
    '//',
    '/home/..',
    checkout,
    `${checkout}/`,
    '/srv/person/',
  ]) {
    const run = clean({ env: { HOME: '/srv/person/deep', WORK }, programs });
    assertRed(run, /WORK/);
    assert.deepEqual(run.calls, [STOP, NETWORK], WORK);
  }
});

test('a folder that no restore has made is left alone, on a computer of GitHub too', () => {
  // Every folder of a restore was new or empty and holds the sign restore-folder: common.sh.
  const files = { 'work/thesis.txt': 'mine', 'work/errors.txt': '' };
  for (const CI of ['', 'true']) {
    const programs = { pnpm: '' };
    const wrong = runRestore('clean.sh', { env: { CI }, sign: false, files, programs });
    assertRed(wrong, /WORK/);
    assert.equal(wrong.file('work/thesis.txt'), 'mine');
  }
});

test('a folder that is missing or still empty needs no sign', () => {
  const empty = mkdtempSync(join(tmpdir(), 'db-empty-'));
  for (const WORK of ['/srv/nothing/here', empty]) {
    const run = clean({ env: { CI: '', WORK } });
    assert.equal(run.status, 0, run.log);
  }
  assert.ok(!existsSync(empty));
});

test('the local database of a person goes only when load.sh has put the rows into it', () => {
  const own = clean({ env: { CI: '' } });
  assert.deepEqual([own.status, own.calls, isGone(own)], [0, [], true], own.log);
  const filled = clean({ env: { CI: '' }, files: { 'work/rows-are-local': '' } });
  assert.deepEqual([filled.status, filled.calls], [0, [STOP, NETWORK]], filled.log);
});

test('the migration files that start.sh set aside go back to the checkout of a person', () => {
  const files = { 'work/aside/2_new.sql': 'mine', 'work/aside/3_new.sql': 'old' };
  const run = clean({ env: { CI: '' }, files: { ...files, 'migrations/3_new.sql': 'newer' } });
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file('migrations/2_new.sql'), 'mine');
  assert.equal(run.file('migrations/3_new.sql'), 'newer');
  assert.ok(isGone(run));
});
