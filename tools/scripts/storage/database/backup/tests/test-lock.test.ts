// Step «Get the lock of the restore test»: the key of the job `restore` of this run. Whatever goes
// wrong here, the night still gets its copy: a yellow line, a green step, and no second lock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runScript } from '../testing/run-script.ts';
import { TELLTALE } from '../testing/secrets.ts';
import {
  assertWithout,
  ENV,
  FILE,
  GH,
  GOOD,
  job,
  KEY,
  LIST,
  list,
  lock,
  NAME,
} from '../testing/test-lock-trial.ts';

test('the public half of the key of this attempt is handed on', () => {
  const run = lock();
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(run.outputs, { recipient: KEY });
  assert.doesNotMatch(run.log, /::/);
  const fetched = run.calls.filter((call) => call.startsWith('gh run '));
  assert.equal(fetched.length, 1);
  assert.match(fetched[0] ?? '', /^gh run download 77 --repo o\/r --name restore-key-77-2 --dir /);
});

test('a file that another job has planted under this name gives no lock', () => {
  const early = { ...FILE, created_at: '2026-12-20T02:00:59Z' };
  const longer = ['-zz', '.anything', '1'].map((tail) => ({ ...FILE, name: `${NAME}${tail}` }));
  const planted = [[early], ...longer.flatMap((one) => [[one], [one, FILE]]), [FILE, FILE]];
  for (const files of planted) {
    const run = lock({ 'list.json': list(...files) });
    assertWithout(run, /did not come/);
    assert.ok(run.calls.every((call) => !call.startsWith('gh run ')));
  }
  // The upload of the job «restore» fails when its name is taken.
  for (const upload of [null, 'failure']) {
    const run = lock({ 'jobs.json': job('in_progress', null, upload) });
    assertWithout(run, /did not come/);
  }
});

test('no key in time: the copy is made without it', () => {
  assertWithout(lock({ 'list.json': '{"artifacts":[]}' }), /did not come/);
  const queued = { jobs: [{ name: 'restore', status: 'queued', started_at: null, steps: [] }] };
  assertWithout(lock({ 'jobs.json': JSON.stringify(queued) }), /did not come/);
  // The private half of another attempt's key is gone.
  const others = LIST.replace(NAME, 'restore-key-77-3').replace('T01:', 'T02:');
  assertWithout(lock({ 'list.json': others }), /did not come/);
});

test('three minutes are the most, and no call can hang for longer', () => {
  const timeout = 'echo "$LIMIT" >> limits; exit 124';
  const { LIMIT: _, ...env } = ENV;
  const run = runScript('test-lock.sh', { env, files: GOOD, programs: { gh: GH, timeout } });
  assertWithout(run, /did not come/);
  assert.equal(run.files.limits, '180\n');
  assert.match(run.calls[0] ?? '', /^timeout 200 bash \S+\/restore\/wait\.sh$/);
});

test('the job «restore» has ended without a key: the night does not wait for it', () => {
  for (const conclusion of ['failure', 'cancelled', 'success']) {
    const jobs = job('completed', conclusion, 'skipped');
    const files = { 'list.json': '{"artifacts":[]}', 'jobs.json': jobs };
    const run = lock(files, { sleep: 'echo waited >> slept' });
    assertWithout(run, /did not come/);
    assert.equal(run.files.slept, undefined, conclusion);
  }
});

test('GitHub fails or its programs are missing: no word of theirs, and still green', () => {
  assertWithout(lock({}, { gh: TELLTALE }), /did not come/);
  assertWithout(lock({}, { jq: TELLTALE }), /did not come/);
});
