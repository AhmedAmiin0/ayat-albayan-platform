// Which step of db-backup.yml holds which secret, and that no other step does. The log of a run is
// public, and GitHub prints each step's env: only secrets are masked, variables are readable.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OWNER_KEYS } from '../testing/secrets.ts';
import type { Step } from '../testing/workflow/index.ts';
import { jobOf, nameOf, render, stepOf, workflow } from '../testing/workflow/index.ts';

const namesIn = (part: unknown, kind: 'secrets' | 'vars'): string[] => {
  const found = [...JSON.stringify(part).matchAll(new RegExp(`\\b${kind}\\.(\\w+)`, 'g'))];
  return [...new Set(found.map(([, name = '']) => name))].sort();
};
const holders = (part: (step: Step) => string[]): Record<string, string[]> => {
  const all = jobOf('dump').steps.map((step): [string, string[]] => [nameOf(step), part(step)]);
  return Object.fromEntries(all.filter(([, names]) => names.length > 0));
};

const DB = ['SSH_KNOWN_HOSTS', 'SSH_PRIVATE_KEY', 'VPS_HOST', 'VPS_SSH_PRIVATE_KEY'];
const MINIO = ['BACKUP_MINIO_ACCESS_KEY', 'BACKUP_MINIO_SECRET_KEY'];
const SECOND = ['ACCESS_KEY', 'BUCKET', 'SECRET_KEY', 'URL'].map((name) => `BACKUP_SECOND_${name}`);

test('each secret goes to the steps that need it and to no other', () => {
  assert.deepEqual(
    holders((step) => namesIn(step, 'secrets')),
    {
      'Check the switch': [...DB, 'BACKUP_SECOND_URL', 'BACKUP_WATCH_URL'].sort(),
      'Connect to the Hostinger database': [...DB, 'VPS_USER'],
      'Copy to MinIO': MINIO,
      'Copy to the second company': SECOND,
      'Tell the watcher': ['BACKUP_WATCH_URL'],
    },
  );
});

test('outside the steps of «dump» there is no secret: not in a job, not in an output', () => {
  const { steps: _, ...frame } = jobOf('dump');
  const { jobs, ...top } = workflow;
  for (const part of [frame, top, jobs.plan, jobs.restore, jobs.verdict])
    assert.deepEqual(namesIn(part, 'secrets'), []);
});

test('the switch learns whether a secret is set, never the secret', () => {
  const { env } = stepOf('dump', 'Check the switch');
  const secrets = namesIn(env, 'secrets').map((name) => `secrets.${name}`);
  const seen = (paths: Record<string, string>): string[] =>
    ['HAS_DB_URL', 'HAS_MINIO', 'HAS_SECOND', 'HAS_WATCH'].map((name) =>
      render(env[name] ?? 'missing', { paths, failed: false, cancelled: false }),
    );
  const set = Object.fromEntries(secrets.map((path) => [path, 'postgresql://s3cret']));
  const minio = { 'vars.BACKUP_MINIO_URL': 'https://files.example.com' };
  assert.deepEqual(seen({ ...set, ...minio }), ['true', 'true', 'true', 'true']);
  assert.deepEqual(seen({}), ['false', 'false', 'false', 'false']);
  const pinned = { 'secrets.VPS_HOST': 'host', 'secrets.SSH_KNOWN_HOSTS': 'pin' };
  assert.equal(seen({ ...pinned, 'secrets.VPS_SSH_PRIVATE_KEY': 'fallback' })[0], 'true');
  assert.equal(seen({ 'secrets.SSH_PRIVATE_KEY': 'only-key' })[0], 'false');
  assert.ok(!Object.values(env).some((text) => /^\$\{\{ secrets\.\w+ \}\}$/.test(text)));
});

test('only the academy socket supplies the database URL', () => {
  const step = stepOf('dump', 'Connect to the Hostinger database');
  assert.equal(step.run, 'bash tools/scripts/storage/database/hostinger.sh postgres');
  const { env } = stepOf('dump', 'Dump and encrypt');
  assert.equal(env.DB_URL, '${{ env.HOSTINGER_DB_URL }}');
  assert.doesNotMatch(JSON.stringify(workflow), /STAGING_DATABASE_URL|SUPABASE_DB_URL/);
});

test('the token of the run goes to what reads runs and their files, nowhere else', () => {
  const all = Object.values(workflow.jobs).flatMap((job) => job.steps);
  const holding = all.filter((step) => JSON.stringify(step).includes('github.token')).map(nameOf);
  assert.deepEqual(holding, [
    'Read the last runs',
    'Get the lock of the restore test',
    'Fetch the file of the last dump',
    'Wait for the copy of this night',
    'Wait for the names of the saved keys',
  ]);
});

test('what stands readable in the log: these variables, nothing about the second company', () => {
  assert.deepEqual(namesIn(workflow, 'vars'), [
    'BACKUP_MINIO_REGION',
    'BACKUP_MINIO_URL',
    'BACKUP_PG_MAJOR',
    'BACKUP_REQUIRED',
    'DB_OTHER_PROJECTS_MB',
  ]);
});

test('the second company has no default bucket: a forgotten name is red, not a wrong place', () => {
  const { env } = stepOf('dump', 'Copy to the second company');
  assert.equal(env.STORE_BUCKET, '${{ secrets.BACKUP_SECOND_BUCKET }}');
});

test('a missing secret can be made red: the switch reads the variable BACKUP_REQUIRED', () => {
  const { env } = stepOf('dump', 'Check the switch');
  assert.equal(env.BACKUP_REQUIRED, '${{ vars.BACKUP_REQUIRED }}');
});

test('the lock is the reviewed file of the repository, and no setting at GitHub changes it', () => {
  assert.doesNotMatch(JSON.stringify(workflow), /OWNER_KEYS|AGE_RECIPIENT/);
  const [checkout] = jobOf('dump').steps;
  const fetched = checkout?.with['sparse-checkout'] ?? 'nothing';
  assert.ok(OWNER_KEYS.replaceAll('\\', '/').endsWith(`/${fetched}/owner-keys.txt`), fetched);
});
