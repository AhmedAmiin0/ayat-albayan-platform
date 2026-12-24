// Guards for ayat-queue and ayat-taker (docs/09 «Heavy work»): heavy work shared by several processes.
// Both are off until the owner names their profiles in .env, and the store may vanish at any time.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { APPS, compose, services } from './compose.fixture.mjs';

const queue = services['ayat-queue'];
const taker = services['ayat-taker'];
const script = queue.command.join('\n');

/** Runs the container's own start line; the store is a stand-in that prints what it is told. */
function startWith(password) {
  const line = script.replaceAll('$$', '$').replace('exec docker-entrypoint.sh', 'store');
  const env = { PATH: process.env.PATH, WORK_QUEUE_PASSWORD: password };
  const { status, stdout } = spawnSync('sh', ['-c', `store() { cat; }\n${line}`], { env });
  return { code: status, input: stdout.toString() };
}

test('each behind its own profile: merging starts neither, and the store can run without a taker', () => {
  assert.deepEqual(queue.profiles, ['queue']);
  assert.deepEqual(taker.profiles, ['taker']);
});

test('the store: pinned by digest, on the project network only', () => {
  assert.match(queue.image, /^valkey\/valkey:9\.2-alpine@sha256:[0-9a-f]{64}$/);
  assert.equal(queue.ports, undefined);
  assert.equal(queue.network_mode, undefined);
});

test('the store never throws a ticket away for room, and keeps them on its disk', () => {
  for (const option of [
    '--maxmemory-policy noeviction',
    '--maxmemory 64mb',
    '--appendonly yes',
    '--appendfsync everysec',
    "--save ''",
  ])
    assert.ok(script.includes(option), option);
  assert.deepEqual(queue.volumes, ['queue-data:/data']);
  assert.ok(Object.hasOwn(compose.volumes, 'queue-data'), 'a named volume, not a host path');
  assert.equal(queue.deploy.resources.limits.memory, '96M');
});

test('the store refuses to start without a password, which no process list shows', () => {
  assert.deepEqual(queue.entrypoint, ['/bin/sh', '-c']);
  assert.deepEqual(startWith('lettersAndDigits1234'), {
    code: 0,
    input: 'requirepass lettersAndDigits1234\n',
  });
  for (const weak of ['', 'short1234567890', 'aSign@inTheAddress1234'])
    assert.deepEqual(startWith(weak), { code: 1, input: '' }, weak);
  assert.doesNotMatch(script, /--requirepass/);
  assert.equal(queue.env_file, undefined, 'the store sees its password and no other secret');
  assert.deepEqual(queue.environment, { WORK_QUEUE_PASSWORD: '${WORK_QUEUE_PASSWORD:-}' });
});

test('one password in .env: every app process gets the address from it, never the cache', () => {
  for (const name of [...APPS, 'ayat-taker']) {
    const url = services[name].environment.WORK_QUEUE_URL;
    assert.equal(url, 'redis://:${WORK_QUEUE_PASSWORD:-}@ayat-queue:6379', name);
  }
});

test('the taker: the app image, no build of its own, as much room beside its heap as the worker', () => {
  assert.equal(taker.environment.APP_ROLE, 'taker');
  assert.equal(taker.environment.WORKER_URL, 'http://ayat-worker:3000');
  assert.equal(taker.image, 'ayat-api:staging');
  assert.equal(taker.pull_policy, 'never');
  assert.equal(taker.build, undefined);
  assert.equal(taker.ports, undefined);
  assert.equal(taker.volumes, undefined, 'papers only: it asks no other container for anything');
  assert.match(taker.environment.NODE_OPTIONS, /=256$/);
  assert.equal(taker.deploy.resources.limits.memory, '768M');
});
