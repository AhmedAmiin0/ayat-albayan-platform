// db-restore-check.yml, the proof on a pull request: it has nothing to lose (no secret, and only
// the public half of a key leaves it) and restores in the order of a real emergency.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { OWNER_KEYS } from '../../backup/testing/secrets.ts';
import { check, CHECK_FILE, ROOT, text, WORKFLOWS } from '../testing/workflow/check.ts';

const FOLDER = 'tools/scripts/storage/database/restore';
const { env, steps, ...job } = check.jobs.restore;
const { lock } = check.jobs;
/** The scripts of all steps, as `load.sh` or `check.sh rows`, in the order they run. */
const scripts = steps.flatMap(({ run }) =>
  [...run.matchAll(/\bbash "\$RESTORE\/([^"]+)"( [a-z]+)?/g)].map(
    ([, path = '', word = '']) => `${path.replace('testing/', '')}${word}`,
  ),
);

test('it runs for pull requests that touch the copy, the way back or a table, one run each', () => {
  assert.deepEqual(check.on.pull_request.paths, [
    'tools/scripts/storage/database/**',
    'packages/db/supabase/migrations/**',
    // The version of PostgreSQL, and the tool that starts it: a new one can change only the lock.
    'packages/db/supabase/config.toml',
    'packages/db/package.json',
    'pnpm-lock.yaml',
    '.github/actions/supabase-ports/**',
    '.github/workflows/db-backup.yml',
    '.github/workflows/db-restore-check.yml',
  ]);
  assert.deepEqual(check.concurrency, {
    group: 'db-restore-check-${{ github.event.pull_request.number }}',
    'cancel-in-progress': true,
  });
  assert.deepEqual(job, { 'runs-on': 'ubuntu-24.04', 'timeout-minutes': 25, permissions: {} });
});

test('a pull request that changes a public key of the owner tries that very file', () => {
  const [scripts = ''] = check.on.pull_request.paths;
  assert.ok(OWNER_KEYS.startsWith(`${ROOT}${scripts.replace(/\*\*$/, '')}`), scripts);
});

test('it may only read, and is given no secret or variable; the token goes to one step', () => {
  assert.deepEqual(check.permissions, { contents: 'read' });
  const asked = [...text.matchAll(/\$\{\{(.+?)\}\}/g)].map(([, inner = '']) => inner.trim());
  assert.deepEqual(asked, [
    'github.event.pull_request.number',
    ...['github.run_id', 'github.run_attempt', 'env.WORK'],
    ...['github.token', 'steps.lock.outputs.recipient'],
  ]);
  for (const [first] of [steps, lock.steps]) {
    assert.match(first?.uses ?? '', /^actions\/checkout@/);
    assert.equal(first?.with['persist-credentials'], 'false');
  }
});

test('it talks to the local database only', () => {
  const { TARGET_URL } = env;
  assert.equal(TARGET_URL, 'postgresql://postgres:postgres@127.0.0.1:54322/postgres');
  assert.deepEqual(text.match(/postgres(?:ql)?:\/\/\S+/g), [TARGET_URL]);
});

test('nothing else leaves the machine: no second upload, no cache, no page of the run', () => {
  assert.deepEqual(
    [...steps, ...lock.steps].flatMap(({ uses }) => uses || []),
    [
      'actions/checkout@v4',
      'actions/upload-artifact@v4',
      'pnpm/action-setup@b906affcce14559ad1aafd4ab0e942779e9f58b1',
      'actions/setup-node@v4',
      './.github/actions/supabase-ports',
      'actions/checkout@v4',
    ],
  );
  assert.doesNotMatch(text, /GITHUB_STEP_SUMMARY|GITHUB_OUTPUT|curl|\bgh /);
});

test('a night, then the way back in the order of an emergency, then every damage', () => {
  assert.deepEqual(scripts, [
    ...['../tools.sh', 'key.sh', 'install.sh', 'check.sh tests'],
    ...['check.sh source', 'check.sh rows', 'check.sh night', 'check.sh leave'],
    ...['open.sh', 'start.sh', 'check.sh target', 'load.sh', 'compare.sh'],
    ...['names.sh', 'check.sh names', 'needs.sh', 'sending.sh', 'check.sh papers'],
    ...['check.sh vault', 'load.sh', 'compare.sh', 'check.sh damage', 'clean.sh'],
  ]);
  assert.equal(env.RESTORE, FOLDER);
  const missing = scripts
    .map((script) => script.replace(/^check\.sh .*/, 'testing/check.sh'))
    .filter((script) => !existsSync(`${ROOT}${FOLDER}/${script}`));
  assert.deepEqual(missing, []);
});

test('nothing stands around a script that could turn its red into green', () => {
  // GitHub gives a step without a shell no pipefail.
  assert.deepEqual(check.defaults, { run: { shell: 'bash' } });
  const ALONE = /^(?:[A-Z]+="\$WORK\/[\w.]+" )?bash "\$RESTORE\/[\w./]+"(?: [a-z]+)?$/;
  const others = steps.map(({ run }) => run).filter((run) => run !== '' && !ALONE.test(run));
  assert.deepEqual(others, [
    'mkdir -m 700 "$RUNNER_TEMP/restore"\necho "WORK=$RUNNER_TEMP/restore" >> "$GITHUB_ENV"\n',
  ]);
});

test('the ports are free before the first database starts', () => {
  const ports = steps.findIndex(({ uses }) => uses.endsWith('/supabase-ports'));
  const source = steps.findIndex(({ run }) => run.includes('check.sh" source'));
  assert.ok(ports > 0 && ports < source);
});

test('every step has a name, and only the clean-up runs after a failure', () => {
  const own = steps.filter(({ uses }) => uses === '');
  assert.deepEqual(
    own.filter(({ name }) => name === ''),
    [],
  );
  const last = steps.at(-1);
  assert.deepEqual([last?.if, last?.run], ['always()', 'bash "$RESTORE/clean.sh"']);
  assert.deepEqual(
    steps.filter((step) => step.if !== undefined),
    [last],
  );
});

test('only this workflow may show the words of an error', () => {
  assert.equal(env.SHOW_ERRORS, '1');
  const others = readdirSync(WORKFLOWS).filter(
    (file) =>
      file !== CHECK_FILE && readFileSync(`${WORKFLOWS}${file}`, 'utf8').includes('SHOW_ERRORS'),
  );
  assert.deepEqual(others, []);
});
