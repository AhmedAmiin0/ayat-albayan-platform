import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOOD, runSet } from '../testing/run-set.ts';
import { compose, versions } from '../testing/set.ts';

const upsOf = (calls: readonly string[]): readonly string[] =>
  calls.filter((call) => call.includes(' up '));

test('it fills the folder of the settings, starts all parts, then asks for the live table', () => {
  const { status, calls, log } = runSet('start.sh');
  assert.equal(status, 0, log);
  const [filled = '', up = '', asked = ''] = calls;
  assert.match(filled, /^run --rm --network none .*\/data\/postgres-config:\/to /);
  assert.ok(filled.includes(versions.SET_POSTGRES));
  assert.match(up, /--env-file \S+\/versions\.env --env-file \S+\/keys\.env .* up -d --wait /);
  assert.match(asked, /to_regclass\('realtime\.messages'\)/);
});

test('red and no start when the keys file is open to others', () => {
  for (const keysMode of [0o640, 0o604, 0o644]) {
    const { status, calls, log } = runSet('start.sh', { keysMode });
    assert.equal(status, 1);
    assert.deepEqual(calls, []);
    assert.match(log, /::error::.*others can read/);
  }
});

const asked = Object.values(compose.services)
  .flatMap(({ environment }) => Object.values(environment))
  .flatMap((value) => [...value.matchAll(/\$\{([A-Z_]+):\?\}/g)].map(([, name = '']) => name));

for (const name of new Set(asked))
  test(`red and no start when the keys file has no ${name}, or an empty one`, () => {
    for (const line of ['', `${name}=\n`]) {
      const keys = (text: string): string => text.replace(new RegExp(`^${name}=.*\n`, 'm'), line);
      const { status, calls, log } = runSet('start.sh', { keys });
      assert.equal(status, 1);
      assert.deepEqual(calls, []);
      assert.ok(log.includes(name));
    }
  });

test('red without a keys file, and without an absolute folder for the data', () => {
  assert.match(runSet('start.sh', { env: { SET_KEYS: '/nowhere' } }).log, /::error::SET_KEYS/);
  const { status, calls, log } = runSet('start.sh', { env: { SET_DATA: 'data' } });
  assert.deepEqual([status, calls], [1, []]);
  assert.match(log, /::error::SET_DATA/);
});

test('red when realtime.messages never comes, with the sentence why', () => {
  const { status, calls, log } = runSet('start.sh', { docker: 'echo f' });
  assert.equal(status, 1);
  assert.ok(calls.length > 10);
  assert.match(log, /::error::.*realtime\.messages/);
});

test('it waits for the table: a late one is enough', () => {
  const late =
    'case "$*" in *to_regclass*) wc -l < "$TRIAL/calls" | grep -qx 5 && echo t; exit 0 ;; esac';
  const { status, calls } = runSet('start.sh', { docker: `${late}\n${GOOD}` });
  assert.deepEqual([status, calls.filter((call) => call.includes('to_regclass')).length], [0, 3]);
});

test('a value of the shell never wins over the two files', () => {
  const docker = `printenv ANON_KEY SET_POSTGRES >> "$TRIAL/calls"\n${GOOD}`;
  const { calls } = runSet('start.sh', {
    docker,
    env: { ANON_KEY: 'from-the-shell', SET_POSTGRES: 'from-the-shell' },
  });
  assert.equal(upsOf(calls).length, 1);
  assert.ok(!calls.includes('from-the-shell'));
});
