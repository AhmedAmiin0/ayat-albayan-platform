// roll.sh and rollback.sh hand the background jobs to the next worker (docs/09 «Worker handover»):
// with no pause when the running worker holds the worker lease, stop-then-start otherwise, so code
// without the lease never runs jobs beside it. Runs the real scripts against roll-fake.mjs.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { at, root, run } from '../roll-fake.mjs';

const UP = ['ayat-worker', 'ayat-pdf', 'ayat-api-a', 'ayat-api-b', 'ayat-lb'];
const OLD = 'docker stop -t 30 id-ayat-worker';
const NEW_HEALTH = '{{end}} id-ayat-worker-new';
// The /health lease ask; `docker compose exec -T ayat-lb` reloads the LB, a different call.
const ASK = 'exec id-ayat-worker';
const ASK_NEW = 'exec id-ayat-worker-new node -e';
const inOrder = (log, parts) => {
  const idx = parts.map((p) => at(log, p));
  return idx.every((i, n) => i >= 0 && (n === 0 || i > idx[n - 1]));
};

test('a worker with the lease code: the new one starts beside it and is healthy BEFORE it stops', () => {
  const r = run('roll.sh', { up: UP });
  assert.equal(r.code, 0, r.out);
  const steps = [
    'ayat.worker-lease',
    'up -d --no-deps --no-recreate --scale ayat-worker=2 ayat-worker',
    NEW_HEALTH,
    OLD,
    'rm id-ayat-worker',
    ASK_NEW,
    'up -d --no-deps ayat-pdf',
  ];
  assert.ok(inOrder(r.log, steps), r.log.join('\n'));
  assert.ok(at(r.log, 'up -d --no-deps ayat-worker') < 0, 'compose never recreates the old one');
  assert.ok(at(r.log, 'stop -t 30 id-ayat-worker-new') < 0);
  assert.match(r.out, /ayat-worker holds the lease/);
});

test('the roll goes on once the new worker says held, after a few «waiting» answers', () => {
  const r = run('roll.sh', { up: UP, waits: 3 });
  assert.equal(r.code, 0, r.out);
  assert.equal(r.log.filter((l) => l.includes(ASK_NEW)).length, 4);
  assert.ok(at(r.log, ASK_NEW) < at(r.log, 'up -d --no-deps ayat-pdf'));
});

test('an unchanged worker (same image, same compose definition) is left alone', () => {
  const r = run('roll.sh', { args: ['--no-build'], up: UP, same: true });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /ayat-worker unchanged/);
  for (const call of ['--scale', ' stop ', 'up -d --no-deps ayat-worker', ASK])
    assert.ok(at(r.log, call) < 0, call);
  const env = run('roll.sh', { args: ['--env-only'], up: UP, same: true });
  assert.ok(at(env.log, '--scale ayat-worker=2') >= 0, '--env-only replaces it to read the new .env');
});

test('the lease ask passes on a /health that says held, and on nothing else', async () => {
  const script = /^LEASE_HELD="(.+)"$/m.exec(readFileSync(root('deploy/staging/roll.sh'), 'utf8'))?.[1];
  assert.ok(script?.includes("fetch('http://127.0.0.1:3000/health')"), 'the port the healthcheck asks');
  let body = '';
  const server = createServer((_, res) => res.end(body));
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const ask = async (answer) => {
    body = answer;
    const url = `http://127.0.0.1:${server.address().port}/health`;
    const node = promisify(execFile)(process.execPath, ['-e', script.replace(/http:[^']+/, url)]);
    return node.then(() => 0, (e) => e.code);
  };
  try {
    const live = { status: 'ok', storage: { driver: 'minio', status: 'ok' } };
    assert.equal(await ask(JSON.stringify({ ...live, lease: 'held' })), 0);
    assert.equal(await ask(JSON.stringify({ ...live, lease: 'waiting' })), 1);
    assert.equal(await ask(JSON.stringify(live)), 1, 'not a worker');
    assert.equal(await ask('not json'), 1);
  } finally {
    server.close();
  }
});

test('first deploy with the lease (old worker without the label): it stops, THEN the new starts', () => {
  const r = run('roll.sh', { up: UP, lease: '' });
  assert.equal(r.code, 0, r.out);
  assert.ok(inOrder(r.log, [OLD, 'up -d --no-deps ayat-worker', 'exec id-ayat-worker node -e']), r.log.join('\n'));
  assert.ok(at(r.log, '--scale') < 0);
});

test('--stop-first: stop-then-start from a worker with the lease too, with any mode', () => {
  for (const same of [false, true]) {
    const r = run('roll.sh', { args: ['--no-build', '--stop-first'], up: UP, same });
    assert.equal(r.code, 0, r.out);
    assert.ok(at(r.log, ' build') < 0);
    assert.ok(inOrder(r.log, [OLD, 'up -d --no-deps ayat-worker', 'up -d --no-deps ayat-pdf']));
    assert.ok(at(r.log, '--scale') < 0);
  }
});

test('two workers running (a handover cut short): both stop before one starts', () => {
  const r = run('roll.sh', { up: UP, files: { '.fake/more-ayat-worker': 'id-ayat-worker-2\n' } });
  assert.equal(r.code, 0, r.out);
  const up = at(r.log, 'up -d --no-deps ayat-worker');
  assert.ok(at(r.log, OLD) < up && at(r.log, 'stop -t 30 id-ayat-worker-2') < up, r.log.join('\n'));
  assert.ok(at(r.log, '--scale') < 0);
});

test('a new worker never healthy is removed; the old one keeps the jobs and the roll fails', () => {
  const r = run('roll.sh', { up: UP, fail: [NEW_HEALTH] });
  assert.notEqual(r.code, 0);
  assert.ok(inOrder(r.log, ['stop -t 30 id-ayat-worker-new', 'rm id-ayat-worker-new']));
  assert.ok(!r.log.includes(OLD), 'the old worker still runs');
  assert.ok(at(r.log, 'up -d --no-deps ayat-pdf') < 0, 'no API copy rolls');
});

test('a worker that never takes the lease fails the roll: never a silent stop of every job', () => {
  for (const lease of ['1', '']) {
    const r = run('roll.sh', { up: UP, lease, fail: [ASK] });
    assert.notEqual(r.code, 0);
    assert.match(r.out, /::error::ayat-worker never took the worker lease/);
    assert.equal(r.log.filter((l) => l.includes(ASK)).length, 30, 'about a minute of asks');
    assert.ok(at(r.log, 'up -d --no-deps ayat-pdf') < 0);
  }
});

test('rollback to code from before the lease: built, every worker stopped, THEN its roll.sh', () => {
  const files = {
    'src.old/marker': 'previous',
    'docker-compose.yml.old': 'services:\n  ayat-lb:\n    image: caddy\n',
    'roll.sh.old': '#!/bin/sh\necho "old roll.sh" >> "$FAKE/log"\n',
  };
  const r = run('rollback.sh', { up: ['ayat-worker'], files });
  assert.equal(r.code, 0, r.out);
  const steps = ['build ayat-worker', OLD, 'rm id-ayat-worker', 'old roll.sh'];
  assert.ok(inOrder(r.log, steps), r.log.join('\n'));
});
