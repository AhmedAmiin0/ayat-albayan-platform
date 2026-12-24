// The frame of db-backup.yml (docs/backups.md): when it starts, what each job may do, and what the
// job that holds the secrets must never contain.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { aDumpNight, jobOf, nameOf, stepOf, workflow } from '../testing/workflow/index.ts';

const ROOT = new URL('../../../../../../', import.meta.url);
const jobs = Object.entries(workflow.jobs);
const steps = jobs.flatMap(([id, job]) => job.steps.map((step) => ({ id, step })));

test('six planned starts off the busy minute, and by hand; one run at a time, not cut off', () => {
  assert.deepEqual(workflow.on, {
    schedule: [{ cron: '17 1,5,9,13,17,21 * * *' }],
    workflow_dispatch: null,
  });
  assert.deepEqual(workflow.concurrency, { group: 'db-backup', 'cancel-in-progress': false });
});

test('plan → dump → verdict; only the job «dump» binds the environment with the secrets', () => {
  const frame = jobs.map(([id, job]) => [id, job.needs, job.environment]);
  assert.deepEqual(frame, [
    ['plan', [], undefined],
    ['dump', ['plan'], 'db-backup'],
    ['verdict', ['plan', 'dump'], undefined],
  ]);
});

test('every job only reads; the two that look at other runs may also read those', () => {
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  const rights = jobs.map(([id, job]) => [id, job.permissions]);
  assert.deepEqual(Object.fromEntries(rights), {
    plan: { contents: 'read', actions: 'read' },
    dump: { contents: 'read', actions: 'read' },
    verdict: { contents: 'read' },
  });
});

test('no job can hang for hours, and no store can use up the time of the next one', () => {
  const limits = jobs.map(([id, job]) => [id, job['runs-on'], job['timeout-minutes']]);
  assert.deepEqual(limits, [
    ['plan', 'ubuntu-24.04', 10],
    ['dump', 'ubuntu-24.04', 60],
    ['verdict', 'ubuntu-24.04', 5],
  ]);
  const { outcomes } = aDumpNight();
  const ran = jobOf('dump').steps.filter((step) => outcomes[nameOf(step)] === 'success');
  const free = ran.filter((step) => step['timeout-minutes'] === undefined).map(nameOf);
  assert.deepEqual(free, ['actions/checkout@v4', 'Check the switch']);
  const minutes = ran.reduce((sum, step) => sum + (step['timeout-minutes'] ?? 0), 0);
  assert.ok(minutes < 60, `${minutes} minutes when every step takes all its time`);
  // The dump takes two to three minutes today.
  assert.equal(stepOf('dump', 'Dump and encrypt')['timeout-minutes'], 20);
});

test('the job with the secrets installs nothing from npm; only «plan» does', () => {
  const NPM = /\b(npm|npx|pnpm|yarn|corepack|node|tsx)\b/;
  for (const id of ['dump', 'verdict'])
    for (const step of jobOf(id).steps) assert.doesNotMatch(`${step.uses} ${step.run}`, NPM, id);
  const runs = jobOf('plan').steps.map((step) => step.run);
  assert.ok(runs.includes('pnpm i --frozen-lockfile --filter @ab/scripts'));
});

test('no action of a third party, and no checkout leaves the token behind', () => {
  const PLAN = /^(actions\/|pnpm\/action-setup@|\.\/\.github\/actions\/)/;
  for (const { id, step } of steps.filter(({ step: { uses } }) => uses !== ''))
    assert.match(step.uses, id === 'plan' ? PLAN : /^actions\//);
  const checkouts = steps.filter(({ step: { uses } }) => uses.startsWith('actions/checkout@'));
  assert.deepEqual(
    checkouts.map(({ id, step }) => [id, step.with['persist-credentials']]),
    [
      ['plan', 'false'],
      ['dump', 'false'],
      ['verdict', 'false'],
    ],
  );
});

test('the jobs after the plan fetch the scripts of the copy, not the whole repository', () => {
  for (const id of ['dump', 'verdict']) {
    const [first] = jobOf(id).steps;
    assert.match(first?.uses ?? '', /^actions\/checkout@/);
    assert.equal(first?.if, undefined);
    assert.equal(first?.with['sparse-checkout'], 'tools/scripts/storage/database/backup', id);
  }
});

test('every script the workflow starts exists, and no expression stands in a shell line', () => {
  for (const { step } of steps) assert.doesNotMatch(step.run, /\$\{\{/, nameOf(step));
  const files = steps.flatMap(({ step }) => step.run.match(/tools\/[\w./-]+\.(?:sh|ts)/g) ?? []);
  assert.equal(files.length, 11);
  for (const file of files) assert.ok(existsSync(fileURLToPath(new URL(file, ROOT))), file);
});

test('a condition over several lines carries no ${{ }}: with a space around, it is true', () => {
  const source = readFileSync(new URL('.github/workflows/db-backup.yml', ROOT), 'utf8');
  const folded = source.match(/^ *if: [>|].*\n.*$/gm) ?? [];
  assert.equal(folded.length, 7);
  for (const lines of folded) assert.doesNotMatch(lines, /\$\{\{/);
});

test('the public file of the run holds the folder of the dump, never that of the vault', () => {
  const uploads = steps.filter(({ step: { uses } }) => uses.startsWith('actions/upload-artifact@'));
  assert.deepEqual(
    uploads.map(({ step }) => step.with),
    [
      {
        name: 'db-backup-${{ github.run_id }}',
        path: 'backup/',
        'retention-days': '90',
        'if-no-files-found': 'error',
        'compression-level': '0',
      },
    ],
  );
});
