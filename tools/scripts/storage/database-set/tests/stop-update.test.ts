import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOOD, runSet } from '../testing/run-set.ts';

const NO_KEYS = { env: { SET_KEYS: '/nowhere' } };

test('stop takes the containers away and says no word about data; it needs no keys', () => {
  const { status, calls } = runSet('stop.sh', NO_KEYS);
  assert.equal(status, 0);
  assert.deepEqual(calls, ['compose -p ayat-database down --timeout 60']);
});

test('stop is red when docker is', () => {
  assert.equal(runSet('stop.sh', { ...NO_KEYS, docker: 'exit 1' }).status, 1);
});

test('update loads the images first, then changes the parts', () => {
  const { status, calls, log } = runSet('update.sh');
  assert.equal(status, 0, log);
  const steps = calls.map((call) => / (pull|run|up|exec)\b/.exec(` ${call}`)?.[1]);
  assert.deepEqual(steps.slice(0, 6), ['exec', 'pull', 'run', 'run', 'up', 'exec']);
  assert.match(calls[2] ?? '', /^run --rm --network none --entrypoint postgres \S+ --version$/);
});

for (const [has, sentence] of [
  ['16', /::error::.*has Postgres 16.*names 17/],
  ['18', /::error::.*has Postgres 18.*names 17/],
  ['', /::error::.*start\.sh/],
] as const)
  test(`update refuses 17 on a set of «${has}», before anything is loaded`, () => {
    const docker = GOOD.replace('echo 17', `echo "${has}"`);
    const { status, calls, log } = runSet('update.sh', { docker });
    assert.deepEqual([status, calls.length], [1, 1]);
    assert.match(log, sentence);
  });

test('update judges the image that was loaded, not the number beside its fingerprint', () => {
  for (const loaded of ['postgres (PostgreSQL) 18.1', '']) {
    const docker = GOOD.replace("echo 'postgres (PostgreSQL) 17.12'", `echo '${loaded}'`);
    const { status, calls, log } = runSet('update.sh', { docker });
    assert.deepEqual([status, calls.length], [1, 3]);
    assert.match(log, /::error::the set has Postgres 17.*the loaded image/);
  }
  const docker = `case "$*" in *--entrypoint*) exit 1 ;; esac\n${GOOD}`;
  assert.match(runSet('update.sh', { docker }).log, /::error::the set has Postgres 17/);
});

test('update leaves everything as it is when an image cannot be loaded', () => {
  const docker = `case "$*" in *" pull"*) exit 1 ;; esac\n${GOOD}`;
  const { status, calls } = runSet('update.sh', { docker });
  assert.deepEqual([status, calls.length], [1, 2]);
});
