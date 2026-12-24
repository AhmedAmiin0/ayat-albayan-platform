// The frame of db-backup.yml (docs/backups.md): when it starts, what each job may do, and what the
// job that holds the secrets must never contain.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  aRestore,
  aTestNight,
  jobOf,
  nameOf,
  stepOf,
  workflow,
} from '../testing/workflow/index.ts';

const ROOT = new URL('../../../../../../', import.meta.url);
const jobs = Object.entries(workflow.jobs);
const steps = jobs.flatMap(([id, job]) => job.steps.map((step) => ({ id, step })));

test('six planned starts off the busy minute, and by hand; one run at a time, not cut off', () => {
  const { schedule, workflow_dispatch: byHand, ...others } = workflow.on;
  assert.deepEqual(schedule, [{ cron: '17 1,5,9,13,17,21 * * *' }]);
  assert.deepEqual(others, {});
  const description =
    'Restore the new copy and compare it, also when that was done this week already';
  assert.deepEqual(byHand, {
    inputs: { restore_test: { description, type: 'boolean', default: false } },
  });
  assert.deepEqual(workflow.concurrency, { group: 'db-backup', 'cancel-in-progress': false });
});

test('plan → dump → verdict, restore beside them; only «dump» binds the environment', () => {
  const frame = jobs.map(([id, job]) => [id, job.needs, job.environment]);
  assert.deepEqual(frame, [
    ['plan', [], undefined],
    ['dump', ['plan'], 'db-backup'],
    ['restore', ['plan'], undefined],
    ['verdict', ['plan', 'dump'], undefined],
  ]);
});

test('every job only reads; those that look at runs and their files may also read these', () => {
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  const rights = jobs.map(([id, job]) => [id, job.permissions]);
  assert.deepEqual(Object.fromEntries(rights), {
    plan: { contents: 'read', actions: 'read' },
    dump: { contents: 'read', actions: 'read' },
    restore: { contents: 'read', actions: 'read' },
    verdict: { contents: 'read' },
  });
});

test('no job can hang for hours, and no store can use up the time of the next one', () => {
  const limits = jobs.map(([id, job]) => [id, job['runs-on'], job['timeout-minutes']]);
  assert.deepEqual(limits, [
    ['plan', 'ubuntu-24.04', 10],
    ['dump', 'ubuntu-24.04', 70],
    ['restore', 'ubuntu-24.04', 100],
    ['verdict', 'ubuntu-24.04', 5],
  ]);
  // The dump takes two to three minutes today.
  assert.equal(stepOf('dump', 'Dump and encrypt')['timeout-minutes'], 20);
});

// GitHub stops a job at its limit as «cancelled»: grey, and no email. A step at its limit is red.
test('a step that hangs is red before the job reaches its own limit', () => {
  const nights = {
    dump: [aTestNight(), 'Check the switch'],
    restore: [aRestore(), 'Make the only folder that ever holds an opened copy'],
  } as const;
  for (const [id, [{ outcomes }, quick]] of Object.entries(nights)) {
    const ran = jobOf(id).steps.filter((step) => outcomes[nameOf(step)] === 'success');
    const free = ran.filter((step) => step['timeout-minutes'] === undefined).map(nameOf);
    assert.deepEqual(free, ['actions/checkout@v4', quick]);
    const minutes = ran.reduce((sum, step) => sum + (step['timeout-minutes'] ?? 0), 0);
    const limit = jobOf(id)['timeout-minutes'];
    assert.ok(minutes < limit, `${id}: ${minutes} minutes when every step takes all its time`);
  }
});

test('the job with the secrets installs nothing from npm; only «plan» and «restore» do', () => {
  const NPM = /\b(npm|npx|pnpm|yarn|corepack|node|tsx)\b/;
  for (const id of ['dump', 'verdict'])
    for (const step of jobOf(id).steps) assert.doesNotMatch(`${step.uses} ${step.run}`, NPM, id);
  // No package of lint, types or tests, and none that runs a program while it is installed.
  const installs = steps.filter(({ step: { run } }) => /\bpnpm\b|install\.sh/.test(run));
  assert.deepEqual(
    installs.map(({ id, step }) => [id, step.run]),
    [
      ['plan', 'pnpm i --frozen-lockfile --ignore-scripts --prod --filter @ab/scripts'],
      ['restore', 'bash "$RESTORE/install.sh"'],
    ],
  );
});

test('one action of a third party, at a fixed commit; no checkout leaves the token behind', () => {
  const WITH_PNPM = /^(actions\/|pnpm\/action-setup@[0-9a-f]{40}$|\.\/\.github\/actions\/)/;
  for (const { id, step } of steps.filter(({ step: { uses } }) => uses !== ''))
    assert.match(step.uses, ['plan', 'restore'].includes(id) ? WITH_PNPM : /^actions\//);
  const checkouts = steps.filter(({ step: { uses } }) => uses.startsWith('actions/checkout@'));
  assert.deepEqual(
    checkouts.map(({ id, step }) => [id, step.with['persist-credentials']]),
    [
      ['plan', 'false'],
      ['dump', 'false'],
      ['restore', 'false'],
      ['verdict', 'false'],
    ],
  );
});

test('the jobs after the plan fetch the scripts of the copy, not the whole repository', () => {
  const FOLDER = 'tools/scripts/storage/database';
  for (const [id, folder] of [
    ['dump', FOLDER],
    ['verdict', `${FOLDER}/backup`],
  ] as const) {
    const own = jobOf(id).steps;
    const fetched = own.map((step) => [step.uses, step.if, step.with['sparse-checkout']]);
    assert.deepEqual(fetched[0], ['actions/checkout@v4', undefined, folder], id);
    const scripts = own.flatMap(({ run }) => run.match(/tools\/\S+/g) ?? []);
    for (const script of scripts) assert.ok(script.startsWith(`${folder}/`), script);
  }
});

test('every script the workflow starts exists, and no expression stands in a shell line', () => {
  for (const { step } of steps) assert.doesNotMatch(step.run, /\$\{\{/, nameOf(step));
  const files = steps.flatMap(({ step }) => step.run.match(/tools\/[\w./-]+\.(?:sh|ts)/g) ?? []);
  assert.equal(files.length, 14);
  for (const file of files) assert.ok(existsSync(fileURLToPath(new URL(file, ROOT))), file);
});

test('a condition over several lines carries no ${{ }}: with a space around, it is true', () => {
  const source = readFileSync(new URL('.github/workflows/db-backup.yml', ROOT), 'utf8');
  const folded = source.match(/^ *if: [>|].*\n.*$/gm) ?? [];
  assert.equal(folded.length, 9);
  for (const lines of folded) assert.doesNotMatch(lines, /\$\{\{/);
});
