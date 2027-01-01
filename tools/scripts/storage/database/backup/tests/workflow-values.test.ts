// What stands behind each value that a step of db-backup.yml gets. A wrong source is silent: the
// last job compares texts, so a size in the place of `late` would never turn a run red.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { STEPS } from '../plan/index.ts';
import { jobOf, nameOf, render, stepOf, workflow } from '../testing/workflow/index.ts';

const of = (path: string): string => `\${{ ${path} }}`;
const DB_URL = of('env.HOSTINGER_DB_URL');
const RUN_ID = of('github.run_id');
const GH_TOKEN = of('github.token');
const TEST_RECIPIENT = of('steps.lock.outputs.recipient');
const VALUES: Record<string, Record<string, string>> = {
  'Read the last runs': { GH_TOKEN, REPO: of('github.repository'), RUN_ID },
  Decide: { RUN_ID, EVENT: of('github.event_name'), RESTORE_TEST: of('inputs.restore_test') },
  'Check the switch': {
    HAS_DB_URL: of(
      "(secrets.SSH_PRIVATE_KEY || secrets.VPS_SSH_PRIVATE_KEY) != '' && secrets.SSH_KNOWN_HOSTS != '' && secrets.VPS_HOST != ''",
    ),
    HAS_MINIO: of("vars.BACKUP_MINIO_URL != ''"),
    HAS_SECOND: of("secrets.BACKUP_SECOND_URL != ''"),
    HAS_WATCH: of("secrets.BACKUP_WATCH_URL != ''"),
    BACKUP_REQUIRED: of('vars.BACKUP_REQUIRED'),
    PLAN_ATTEMPT: of('needs.plan.outputs.attempt'),
    RUN_ATTEMPT: of('github.run_attempt'),
  },
  'Install pg_dump and age': { PG_MAJOR: of("vars.BACKUP_PG_MAJOR || '17'") },
  'Connect to the Hostinger database': {
    SSH_PRIVATE_KEY: of('secrets.SSH_PRIVATE_KEY || secrets.VPS_SSH_PRIVATE_KEY'),
    SSH_KNOWN_HOSTS: of('secrets.SSH_KNOWN_HOSTS'),
    SSH_HOST: of('secrets.VPS_HOST'),
    SSH_USER: of("secrets.VPS_USER || 'root'"),
  },
  'Log the database size': { DB_URL },
  'Get the lock of the restore test': { GH_TOKEN },
  'Dump and encrypt': { DB_URL, TEST_RECIPIENT },
  "Lock the vault's entries": {
    DB_URL,
    NAME: of('steps.make.outputs.name || steps.fetched.outputs.name'),
  },
  'Copy to MinIO': {
    STORE: 'MinIO',
    STORE_SETTINGS: 'BACKUP_MINIO',
    STORE_URL: of('vars.BACKUP_MINIO_URL'),
    STORE_BUCKET: 'db-backups',
    STORE_REGION: of("vars.BACKUP_MINIO_REGION || 'us-east-1'"),
    AWS_ACCESS_KEY_ID: of('secrets.BACKUP_MINIO_ACCESS_KEY'),
    AWS_SECRET_ACCESS_KEY: of('secrets.BACKUP_MINIO_SECRET_KEY'),
  },
  'Copy to the second company': {
    STORE: 'the second company',
    STORE_SETTINGS: 'BACKUP_SECOND',
    STORE_URL: of('secrets.BACKUP_SECOND_URL'),
    STORE_BUCKET: of('secrets.BACKUP_SECOND_BUCKET'),
    STORE_REGION: '',
    AWS_ACCESS_KEY_ID: of('secrets.BACKUP_SECOND_ACCESS_KEY'),
    AWS_SECRET_ACCESS_KEY: of('secrets.BACKUP_SECOND_SECRET_KEY'),
  },
  'Tell the watcher': { WATCH_URL: of('secrets.BACKUP_WATCH_URL') },
  'List the names of the saved keys': {
    DB_URL,
    TEST_RECIPIENT,
    NAME: of('steps.make.outputs.name'),
  },
  'Wait for the copy of this night': {
    GH_TOKEN,
    NAME: `db-backup-${RUN_ID}`,
    JOB: 'dump',
    STEP: STEPS.github,
    LIMIT: '1500',
    OFF: 'the nightly copy is switched off, so there is nothing to restore',
  },
  'Wait for the names of the saved keys': {
    GH_TOKEN,
    NAME: `restore-names-${RUN_ID}-${of('github.run_attempt')}`,
    JOB: 'dump',
    STEP: 'Hand the names to the restore test',
    LIMIT: '480',
    WHAT: 'the names of the saved keys are missing, see the last steps of the job «dump»',
  },
  'Say what needs a person': {
    ACTION: of('needs.plan.outputs.action'),
    MB: of('needs.dump.outputs.mb'),
    OTHER_MB: of('needs.dump.outputs.other_mb'),
    WEEK_MB: of('needs.plan.outputs.week_mb'),
    WEEK_HOURS: of('needs.plan.outputs.week_hours'),
    LATE: of('needs.plan.outputs.late'),
    KEPT: of('needs.dump.outputs.kept'),
  },
};

test('every value of every step comes from exactly this place', () => {
  const steps = Object.values(workflow.jobs).flatMap((job) => job.steps);
  const given = steps.filter(({ env }) => Object.keys(env).length > 0);
  assert.deepEqual(Object.fromEntries(given.map((step) => [nameOf(step), step.env])), VALUES);
});

test('what the job «dump» hands on; an untyped size stays empty, so that it is asked for', () => {
  const { kept: _, ...outputs } = jobOf('dump').outputs;
  assert.deepEqual(outputs, {
    on: of('steps.switch.outputs.on'),
    mb: of('steps.measure.outputs.mb'),
    other_mb: of('vars.DB_OTHER_PROJECTS_MB'),
  });
});

test('the vault file carries the name of the dump beside it, new or fetched', () => {
  const { NAME = '' } = stepOf('dump', "Lock the vault's entries").env;
  for (const from of ['make', 'fetched']) {
    const paths = { [`steps.${from}.outputs.name`]: from };
    assert.equal(render(NAME, { paths, failed: false, cancelled: false }), from);
  }
});

test('one installer for all jobs, under the names that the scripts read', () => {
  const { run } = stepOf('dump', 'Install pg_dump and age');
  assert.equal(run, 'bash tools/scripts/storage/database/tools.sh');
  const text = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
  const [, given = ''] =
    /^printf '%s\\n' (.+) >> "\$\{GITHUB_ENV:-/m.exec(text('../../tools.sh')) ?? [];
  assert.match(text('../../tools.sh'), /PG_MAJOR:-17/);
  const reads = {
    'dump.sh': 'PG_DUMP',
    'measure.sh': 'PSQL',
    'vault.sh': 'PSQL',
    'vault-names.sh': 'PSQL',
  };
  for (const [file, name] of Object.entries(reads)) {
    assert.ok(given.includes(`"${name}=$bin/${name.toLowerCase()}"`), name);
    assert.match(text(`../${file}`), new RegExp(`"\\$\\{?${name}\\b`), file);
  }
});
