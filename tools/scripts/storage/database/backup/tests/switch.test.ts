// Step «Check the switch»: it learns only whether a secret is set, never its value.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withKeys } from '../testing/owner-keys-trial.ts';
import { aPublicKey } from '../testing/public-key.ts';
import { assertNothingLeaked, DB_URL, STORE_URL } from '../testing/secrets.ts';

const KEYS = `# The owner\n${aPublicKey()}\n`;
const NO_KEY = '# The owner has no key yet\n';
const ON = { HAS_DB_URL: 'true' };
const ALL = { ...ON, HAS_MINIO: 'true', HAS_SECOND: 'true', HAS_WATCH: 'true' };
const REQUIRED = { BACKUP_REQUIRED: 'true' };
const NOT_REQUIRED: Record<string, string>[] = [
  {},
  { BACKUP_REQUIRED: '' },
  { BACKUP_REQUIRED: 'false' },
];
const INCOMPLETE: [string, Record<string, string>][] = [
  [NO_KEY, {}],
  [NO_KEY, ON],
  ['', ON],
  ['\n\n', ON],
  [KEYS, {}],
  [KEYS, { HAS_DB_URL: 'false' }],
  // The file itself is gone.
  [KEYS, { ...ON, OWNER_KEYS: 'nowhere.txt' }],
];

test('no address or no public key: off, green, and the notice says what to add', () => {
  for (const [keys, env] of INCOMPLETE) {
    const run = withKeys(keys, env);
    assert.equal(run.status, 0, run.log);
    assert.equal(run.outputs.on, 'false');
    assert.match(
      run.log,
      /^::notice::.*VPS_HOST.*SSH_KNOWN_HOSTS.*database\/owner-keys\.txt \(docs\/backups\.md\)\n$/,
    );
  }
});

test('not required (unset, empty or false) stays a green notice', () => {
  for (const env of NOT_REQUIRED) {
    const run = withKeys(NO_KEY, { ...ON, ...env });
    assert.equal(run.status, 0, run.log);
    assert.equal(run.outputs.on, 'false');
    assert.match(run.log, /::notice::/);
  }
});

test('required and something missing: the run is red, not a notice', () => {
  for (const [keys, env] of INCOMPLETE) {
    const run = withKeys(keys, { ...env, ...REQUIRED });
    assert.equal(run.status, 1, run.log);
    assert.match(run.log, /::error::.*BACKUP_REQUIRED/);
    assert.doesNotMatch(run.log, /::notice::/);
    assert.notEqual(run.outputs.on, 'true');
  }
});

test('everything set: on, both stores named, nothing to say', () => {
  for (const flag of [...NOT_REQUIRED, REQUIRED]) {
    const run = withKeys(KEYS, { ...ALL, ...flag });
    assert.equal(run.status, 0, run.log);
    assert.deepEqual(run.outputs, { minio: 'true', second: 'true', on: 'true' });
    assert.doesNotMatch(run.log, /::/);
  }
});

test('a store or the watcher not set up yet: one notice names its settings', () => {
  const minio = ['BACKUP_MINIO_URL', 'BACKUP_MINIO_ACCESS_KEY', 'BACKUP_MINIO_SECRET_KEY'];
  const second = ['URL', 'BUCKET', 'ACCESS_KEY', 'SECRET_KEY'].map((n) => `BACKUP_SECOND_${n}`);
  const rows = [
    { missing: 'HAS_MINIO', settings: minio, output: 'minio' },
    { missing: 'HAS_SECOND', settings: second, output: 'second' },
    { missing: 'HAS_WATCH', settings: ['BACKUP_WATCH_URL'], output: undefined },
  ];
  for (const { missing, settings, output } of rows) {
    const run = withKeys(KEYS, { ...ALL, [missing]: 'false' });
    assert.equal(run.status, 0, run.log);
    assert.equal(run.outputs.on, 'true');
    assert.deepEqual(run.log.match(/BACKUP_\w+/g), settings);
    assert.match(run.log, /^::notice::.*docs\/backups\.md\)\n$/);
    const off = Object.keys(run.outputs).filter((key) => run.outputs[key] === 'false');
    assert.deepEqual(off, output === undefined ? [] : [output]);
  }
});

test('started again with the plan of an earlier attempt: red, and nothing is switched on', () => {
  for (const attempts of [
    { PLAN_ATTEMPT: '1', RUN_ATTEMPT: '2' },
    { PLAN_ATTEMPT: '', RUN_ATTEMPT: '1' },
  ]) {
    const run = withKeys(KEYS, { ...ALL, ...attempts });
    assert.equal(run.status, 1, run.log);
    assert.match(run.log, /^::error::.*old plan.*Run workflow.*docs\/backups\.md\)\n$/);
    assert.deepEqual(run.outputs, {});
  }
  const again = { ...ALL, PLAN_ATTEMPT: '2', RUN_ATTEMPT: '2' };
  assert.equal(withKeys(KEYS, again).outputs.on, 'true', 'all jobs started again');
});

test('a value given by mistake in place of true counts as not set and is not repeated', () => {
  const env = { HAS_DB_URL: DB_URL, HAS_MINIO: STORE_URL, HAS_SECOND: STORE_URL };
  const run = withKeys(KEYS, env);
  assert.deepEqual(run.outputs, { minio: 'false', second: 'false', on: 'false' });
  assertNothingLeaked(run.log);
});
