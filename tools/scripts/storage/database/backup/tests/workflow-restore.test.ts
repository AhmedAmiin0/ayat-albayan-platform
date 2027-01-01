// The job `restore` of db-backup.yml: the copy of this night is opened, loaded and compared on a
// rented machine. It sees the rows of the academy, so it gets no secret and hands nothing out.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { check } from '../../restore/testing/workflow/check.ts';
import { RESTORE_JOB, STEPS } from '../plan/index.ts';
import { aRestore, jobOf, nameOf, starts, stepOf } from '../testing/workflow/index.ts';

const job = jobOf(RESTORE_JOB);
const CLEAN = 'Remove the opened copy, the key and the restored database';
const PNPM = 'pnpm/action-setup@b906affcce14559ad1aafd4ab0e942779e9f58b1';
const [WAIT, FETCH] = ['Wait for the copy of this night', 'Fetch the copy of this night'];
const BEFORE = [
  'actions/checkout@v4',
  'Make the only folder that ever holds an opened copy',
  'Install the PostgreSQL programs and age',
  'Make the key of this run',
  'Hand out the public half of the key',
  PNPM,
  'actions/setup-node@v4',
  'Install what the scripts need',
  WAIT,
];
const AFTER = [
  FETCH,
  './.github/actions/supabase-ports',
  'Open the copy',
  'Start a database at the migrations of the copy',
  'Load the rows',
  STEPS.compare,
  'Wait for the names of the saved keys',
  'Fetch the names of the saved keys',
  'Open the names of the saved keys',
  'Is every key there that the rows need?',
  'Switch the sending off and on again',
];
const outcomesOf = (names: string[], outcome: string): Record<string, string> =>
  Object.fromEntries(names.map((name) => [name, outcome]));

test('it starts beside the dump when the plan asks for a test, and only then', () => {
  const at = (told: string, failed = false): boolean =>
    starts(job, { needs: { 'plan.test': told } }, { failed });
  assert.deepEqual(
    ['true', 'false', ''].map((told) => at(told)),
    [true, false, false],
  );
  assert.equal(at('true', true), false, 'the plan failed after it wrote its answer');
  assert.deepEqual(job.needs, ['plan']);
});

test('it holds no secret, no variable of the environment, and no address but the local one', () => {
  assert.equal(job.environment, undefined);
  assert.doesNotMatch(JSON.stringify(job), /\bsecrets\b|\bvars\b/);
  assert.deepEqual(job.env, {
    RESTORE: 'tools/scripts/storage/database/restore',
    TARGET_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
  });
  assert.deepEqual(job.defaults, { run: { shell: 'bash' } });
});

test('the key first, so that the dump does not wait for npm; the clean-up last', () => {
  assert.deepEqual(job.steps.map(nameOf), [...BEFORE, ...AFTER, CLEAN]);
});

test('a good test runs every step', () => {
  const night = aRestore();
  assert.deepEqual(night.outcomes, outcomesOf([...BEFORE, ...AFTER, CLEAN], 'success'));
  assert.equal(night.red, false);
});

test('switched off: green, and nothing but the clean-up runs, so the plan counts no test', () => {
  const night = aRestore({ tells: { 'copy.name': '' } });
  assert.deepEqual(night.outcomes, {
    ...outcomesOf([...BEFORE, CLEAN], 'success'),
    ...outcomesOf(AFTER, 'skipped'),
  });
  assert.equal(night.red, false);
});

test('one red step stops the rest and turns the run red; the clean-up always runs', () => {
  const all = [...BEFORE, ...AFTER];
  for (const [index, broken] of all.entries()) {
    const night = aRestore({ breaks: [broken] });
    assert.deepEqual(night.outcomes, {
      ...outcomesOf(all.slice(0, index), 'success'),
      [broken]: 'failure',
      ...outcomesOf(all.slice(index + 1), 'skipped'),
      [CLEAN]: 'success',
    });
    assert.equal(night.red, true, broken);
  }
  assert.equal(stepOf(RESTORE_JOB, CLEAN).if, 'always()');
});

test('every shell line is one script alone, so that nothing turns its red into green', () => {
  const lines = job.steps.filter(({ run }) => run !== '').map(({ run }) => run.trimEnd());
  assert.deepEqual(lines, [
    'mkdir -m 700 "$RUNNER_TEMP/restore"\necho "WORK=$RUNNER_TEMP/restore" >> "$GITHUB_ENV"',
    'bash "$RESTORE/../tools.sh"',
    'bash "$RESTORE/key.sh"',
    'bash "$RESTORE/install.sh"',
    'bash "$RESTORE/wait.sh"',
    'COPY="$WORK/backup" bash "$RESTORE/open.sh"',
    'bash "$RESTORE/start.sh"',
    'bash "$RESTORE/load.sh"',
    'bash "$RESTORE/compare.sh"',
    'bash "$RESTORE/wait.sh"',
    'LOCKED="$WORK/names" bash "$RESTORE/names.sh"',
    'NAMES="$WORK/names.txt" bash "$RESTORE/needs.sh"',
    'bash "$RESTORE/sending.sh"',
    'bash "$RESTORE/clean.sh"',
  ]);
});

test('what a pull request proves is what the night does: the same script under the same name', () => {
  const proved = new Map(
    check.jobs.restore.steps
      .filter(({ name, run }) => run !== '' && !name.startsWith('Again · '))
      .map(({ name, run }) => [run, name.replace(/^.* · /, '').toLowerCase()]),
  );
  const own = job.steps.filter(({ run }) => run !== '' && !run.includes('wait.sh'));
  assert.equal(own.length, 12);
  for (const { name, run } of own) assert.equal(name.toLowerCase(), proved.get(run), run);
});

test('each file that is fetched is the one that was waited for, and lands where it is read', () => {
  const RESTORE = '../../restore/';
  const read = (file: string): string =>
    readFileSync(new URL(`${RESTORE}${file}`, import.meta.url), 'utf8');
  for (const [name, id, folder] of [
    [FETCH, 'copy', 'backup'],
    ['Fetch the names of the saved keys', 'names', 'names'],
  ] as const)
    assert.deepEqual(stepOf(RESTORE_JOB, name).with, {
      name: `\${{ steps.${id}.outputs.name }}`,
      path: `\${{ env.WORK }}/${folder}`,
    });
  const waits = job.steps.filter(({ run }) => run.includes('wait.sh'));
  const values = waits.flatMap(({ env }) => Object.keys(env)).filter((key) => key !== 'GH_TOKEN');
  for (const value of new Set(values)) assert.match(read('wait.sh'), new RegExp(`\\b${value}\\b`));
});
