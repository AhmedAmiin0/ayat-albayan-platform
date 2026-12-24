// db-backup.yml against the files it starts: the names the plan looks for in older runs, and the
// values each script asks for. A wrong name reads as empty at GitHub and fails nowhere else.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SIZE_JOB, STEPS } from '../plan/index.ts';
import type { Job } from '../testing/workflow/index.ts';
import { jobOf, nameOf, render, stepOf, workflow } from '../testing/workflow/index.ts';

const script = (name: string): string =>
  readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
/** Not `restore/needs.sh`, which is a script. */
const pathsIn = (part: unknown, from: 'steps' | 'needs'): string[] =>
  [...JSON.stringify(part).matchAll(new RegExp(`(?<![\\w/])${from}\\.([\\w.]+)`, 'g'))].map(
    ([, path = '']) => path,
  );

test('the steps the plan looks for stand in the job «dump» under exactly these names', () => {
  const steps = jobOf('dump').steps.map((step) => [step.name, step.id]);
  const { compare: _, ...ofDump } = STEPS;
  const wanted = Object.entries(ofDump).map(([key, name]) => [name, key === 'dump' ? 'make' : key]);
  for (const [name, id] of wanted)
    assert.deepEqual(
      steps.filter(([own]) => own === name),
      [[name, id]],
    );
});

test('the last job carries the size in its name, in the form the plan reads a week later', () => {
  const last = Object.values(workflow.jobs).at(-1);
  const named = (mb: string): string =>
    render(last?.name ?? '', {
      paths: { 'needs.dump.outputs.mb': mb },
      failed: false,
      cancelled: false,
    });
  assert.equal(named('204'), 'database size: 204 MB');
  assert.equal(SIZE_JOB.exec(named('204'))?.[1], '204');
  assert.equal(named(''), 'database size: unknown MB');
  assert.equal(SIZE_JOB.exec(named('')), null);
});

test('no store id is part of another: the stores of a refill are looked up in one text', () => {
  const ids = Object.keys(STEPS);
  for (const id of ids)
    assert.deepEqual(
      ids.filter((other) => other.includes(id)),
      [id],
    );
});

test('every steps.… names a step above it in the same job', () => {
  for (const { steps, outputs } of Object.values(workflow.jobs)) {
    const parts = [
      ...steps.map((step) => ({ part: step, at: nameOf(step) })),
      { part: outputs, at: 'outputs' },
    ];
    const lost = parts.flatMap(({ part, at }, index) => {
      const above = steps.slice(0, index).map(({ id }) => id);
      const paths = pathsIn(part, 'steps').filter((path) => !above.includes(path.split('.')[0]));
      return paths.map((path) => `${at}: steps.${path}`);
    });
    assert.deepEqual(lost, []);
  }
});

test('every needs.… names a job it waits for and an output that this job gives', () => {
  const gives = (job: Job, path: string): boolean => {
    const [from = '', , name = ''] = path.split('.');
    return job.needs.includes(from) && name in jobOf(from).outputs;
  };
  for (const [id, job] of Object.entries(workflow.jobs))
    for (const path of pathsIn(job, 'needs')) assert.ok(gives(job, path), `${id}: needs.${path}`);
});

test('every script gets the values it asks for, and no other', () => {
  const STORE = ['STORE', 'STORE_SETTINGS', 'STORE_URL', 'STORE_BUCKET', 'STORE_REGION'];
  const PUT = [...STORE, 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'];
  const TRY = ['PLAN_ATTEMPT', 'RUN_ATTEMPT'];
  const HAS = ['HAS_DB_URL', 'HAS_MINIO', 'HAS_SECOND', 'HAS_WATCH'];
  const READ = 'plan/facts.sh "$RUNNER_TEMP/runs"';
  const NAMES = 'List the names of the saved keys';
  const asks: [string, string, string, string[]][] = [
    ['plan', 'Read the last runs', READ, ['GH_TOKEN', 'REPO', 'RUN_ID']],
    ['dump', 'Check the switch', 'switch.sh', [...HAS, 'AGE_RECIPIENT', 'BACKUP_REQUIRED', ...TRY]],
    ['dump', 'Log the database size', 'measure.sh', ['DB_URL']],
    ['dump', 'Get the lock of the restore test', 'test-lock.sh', ['GH_TOKEN']],
    ['dump', 'Dump and encrypt', 'dump.sh', ['DB_URL', 'AGE_RECIPIENT', 'TEST_RECIPIENT']],
    ['dump', 'Check the fetched file', 'fetched.sh', []],
    ['dump', "Lock the vault's entries", 'vault.sh', ['DB_URL', 'AGE_RECIPIENT', 'NAME']],
    ['dump', 'Copy to MinIO', 'put.sh', PUT],
    ['dump', 'Copy to the second company', 'put.sh', PUT],
    ['dump', 'Tell the watcher', 'watch.sh', ['WATCH_URL']],
    ['dump', NAMES, 'vault-names.sh', ['DB_URL', 'TEST_RECIPIENT', 'NAME']],
    [
      'verdict',
      'Say what needs a person',
      'verdict.sh',
      ['ACTION', 'MB', 'OTHER_MB', 'WEEK_MB', 'WEEK_HOURS', 'LATE', 'KEPT'],
    ],
  ];
  for (const [job, name, line, values] of asks) {
    const [file = ''] = line.split(' ');
    const step = stepOf(job, name);
    // The whole line: with a `|| true` behind it a store that is down would look served.
    assert.equal(step.run, `bash tools/scripts/storage/database/backup/${line}`, name);
    assert.deepEqual(Object.keys(step.env).sort(), [...values].sort(), name);
    // The token has no place in a script: gh itself reads it.
    const unread = values.filter((value) => !new RegExp(`\\b${value}\\b`).test(script(file)));
    assert.deepEqual(
      unread.filter((value) => value !== 'GH_TOKEN'),
      [],
      file,
    );
  }
});

test('only the size, the watcher and the test may fail in silence; the last word is said', () => {
  const quiet = Object.values(workflow.jobs)
    .flatMap(({ steps }) => steps)
    .filter((step) => step['continue-on-error']);
  assert.deepEqual(quiet.map(nameOf), [
    'Log the database size',
    'Get the lock of the restore test',
    'Tell the watcher',
    'List the names of the saved keys',
    'Hand the names to the restore test',
  ]);
  assert.equal(stepOf('verdict', 'Say what needs a person').if, undefined);
});

test('a store that is half set up names the settings that its step really reads', () => {
  const read = (name: string): string[][] => {
    const { env } = stepOf('dump', name);
    const values = [env.STORE_URL, env.STORE_BUCKET, env.AWS_ACCESS_KEY_ID];
    const found = [...values, env.AWS_SECRET_ACCESS_KEY].map(
      (text) => /\.(\w+) \}\}$/.exec(text ?? '')?.[1] ?? 'fixed',
    );
    const named = ['URL', 'BUCKET', 'ACCESS_KEY', 'SECRET_KEY'];
    return [found, named.map((end) => `${env.STORE_SETTINGS ?? ''}_${end}`)];
  };
  const [second = [], names] = read('Copy to the second company');
  assert.deepEqual(second, names);
  const [minio = [], [url, , ...keys] = []] = read('Copy to MinIO');
  assert.deepEqual(minio, [url, 'fixed', ...keys]);
});
