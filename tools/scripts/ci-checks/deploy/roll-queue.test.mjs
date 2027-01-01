// roll.sh with the optional containers of heavy work, ayat-queue and ayat-taker (docs/09).
// run while their profile is on, go when it is off, and never fail a deploy: without them the
// worker does everything from the table. Runs the real script against roll-fake.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at, run, SERVICES } from '../roll-fake.mjs';
import { MARK } from './row-check.fixture.mjs';

const UP = ['ayat-worker', 'ayat-pdf', 'ayat-api-a', 'ayat-api-b', 'ayat-lb'];
const BOTH = ['ayat-queue', 'ayat-taker'];
/** It waits: a store that exits again (no password) was started all the same, says `up`. */
const START_QUEUE = 'up -d --no-deps --wait --wait-timeout 30 ayat-queue';
const START_TAKER = 'up -d --no-deps ayat-taker';
const NEW_WORKER = '--scale ayat-worker=2 ayat-worker';

test('no profile: neither is started, stopped or asked for anything', () => {
  const r = run('roll.sh', { up: UP });
  assert.equal(r.code, 0, r.out);
  for (const call of [START_QUEUE, START_TAKER, 'id-ayat-queue', 'id-ayat-taker'])
    assert.ok(at(r.log, call) < 0, call);
});

test('both on: the store before the worker, the taker last, once everything else serves', () => {
  const r = run('roll.sh', { up: UP, optional: BOTH });
  assert.equal(r.code, 0, r.out);
  const steps = [START_QUEUE, NEW_WORKER, 'up -d --no-deps ayat-lb', START_TAKER];
  const idx = steps.map((s) => at(r.log, s));
  assert.ok(idx.every((i, n) => i >= 0 && (n === 0 || i > idx[n - 1])), r.log.join('\n'));
  assert.match(r.out, /ayat-taker healthy/);
});

test('--env-only recreates the taker, so it reads the new .env; the store keeps running', () => {
  const r = run('roll.sh', { args: ['--env-only'], up: [...UP, ...BOTH], optional: BOTH });
  assert.equal(r.code, 0, r.out);
  assert.ok(at(r.log, 'up -d --no-deps --force-recreate ayat-taker') >= 0, r.log.join('\n'));
  assert.ok(at(r.log, START_QUEUE) >= 0);
});

test('--env-only: the old taker stops before the new worker reads WORK_OFF, or both would print', () => {
  const r = run('roll.sh', { args: ['--env-only'], up: [...UP, ...BOTH], optional: BOTH });
  const stop = at(r.log, 'docker stop -t 30 id-ayat-taker');
  assert.ok(stop >= 0 && stop < at(r.log, NEW_WORKER), r.log.join('\n'));
});

test('a deploy of new code leaves the taker at work until its own turn', () => {
  const r = run('roll.sh', { up: [...UP, ...BOTH], optional: BOTH });
  assert.ok(at(r.log, 'docker stop -t 30 id-ayat-taker') < 0, r.log.join('\n'));
});

test('a store or a taker that does not come up only warns: the release is live and noted', () => {
  const up = [...UP, 'ayat-taker'];
  const files = { 'src/.release-sha': 'abc' };
  const r = run('roll.sh', { up, files, optional: BOTH, fail: [START_QUEUE, START_TAKER] });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /::warning::ayat-queue did not start/);
  assert.match(r.out, /::warning::ayat-taker not healthy/);
  assert.doesNotMatch(r.out, /ayat-taker healthy/, 'the old one that still runs is not the new one');
  assert.equal(r.text('.api.sha'), 'abc');
});

test('a PDF sandbox that could not be created is not called healthy for the old one that runs', () => {
  const r = run('roll.sh', { up: UP, fail: ['up -d --no-deps ayat-pdf'] });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /::warning::ayat-pdf not healthy/);
  assert.doesNotMatch(r.out, /ayat-pdf healthy/);
});

test('the last call brings up all that must run, by name, and leaves the two optional ones out', () => {
  const r = run('roll.sh', { up: UP, optional: BOTH });
  const last = r.log.find((l) => l.includes('--no-recreate --remove-orphans'));
  assert.deepEqual(last?.split('--remove-orphans ')[1]?.split(' ').toSorted(), SERVICES.toSorted());
});

test('the services cannot be read: the roll ends before it starts or stops anything', () => {
  const up = [...UP, ...BOTH];
  const r = run('roll.sh', { up, optional: BOTH, fail: ['config --services'] });
  assert.notEqual(r.code, 0);
  assert.deepEqual(r.log.filter((l) => / (up|stop) /.test(l)), []);
  assert.ok(r.has(MARK), 'rollback.sh then only puts the files back');
  assert.equal(r.names.staging, 'img-old', 'the name is the running image again');
});

test('a profile switched off: its container is stopped and removed, compose would leave it running', () => {
  const r = run('roll.sh', { up: [...UP, ...BOTH] });
  assert.equal(r.code, 0, r.out);
  for (const id of ['id-ayat-queue', 'id-ayat-taker']) {
    const stop = at(r.log, `docker stop -t 30 ${id}`);
    assert.ok(stop >= 0 && at(r.log, `docker rm ${id}`) > stop, id);
  }
  const stopped = (name) => at(r.log, `docker stop -t 30 id-${name}`);
  assert.ok(stopped('ayat-taker') < stopped('ayat-queue'));
  const stuck = run('roll.sh', { up: [...UP, ...BOTH], fail: ['stop -t 30 id-ayat-queue'] });
  assert.equal(stuck.code, 0, stuck.out);
  assert.match(stuck.out, /::warning::ayat-queue is off in \.env and could not be stopped/);
});

test('--stop-first: the taker runs jobs too, so it stops before the new worker starts', () => {
  const args = ['--stop-first'];
  const r = run('roll.sh', { args, up: [...UP, ...BOTH], optional: BOTH });
  assert.equal(r.code, 0, r.out);
  const stop = at(r.log, 'docker stop -t 30 id-ayat-taker');
  const start = at(r.log, 'up -d --no-deps ayat-worker');
  assert.ok(stop >= 0 && stop < start && start < at(r.log, START_TAKER), r.log.join('\n'));
});

test('--stop-first with a taker that will not stop: a warning, and the deploy goes on', () => {
  const fail = ['stop -t 30 id-ayat-taker'];
  const args = ['--stop-first'];
  const r = run('roll.sh', { args, up: [...UP, ...BOTH], optional: BOTH, fail });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /::warning::the old ayat-taker did not stop/);
});
