// wait.sh: one job waits for the file that another job of the same run makes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';
import { artifacts, ASKING, BUSY, jobs, MADE, MINE, NEW } from '../testing/wait-trial.ts';
import { OLD, SHORT, SINCE, STARTED, told, wait } from '../testing/wait-trial.ts';

const asked = (run: RestoreRun, what: string): string[] =>
  run.calls.filter((call) => call.startsWith('gh ') && call.includes(what));

function assertNoName(run: RestoreRun, reason: RegExp): void {
  assertRed(run, reason);
  assert.deepEqual(run.outputs, []);
}

test('the file of this run is named, and no call to GitHub can hang', () => {
  const run = wait(told(MADE, NEW, MINE));
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(run.outputs, ['name=restore-copy-77']);
  const calls = run.calls.filter((call) => !call.startsWith('sleep '));
  assert.equal(calls.length, 4);
  assert.ok(calls.every((call) => /^(timeout 30 )?gh api --method GET repos\/owner/.test(call)));
});

test('it asks again until the file is there', () => {
  const run = wait({
    ...told(MADE, NEW),
    'list-1.json': artifacts(),
    'list-2.json': artifacts(MINE),
  });
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(run.outputs, ['name=restore-copy-77']);
  assert.equal(asked(run, '/artifacts').length, 3);
});

test('a file that was there before the job began, or an expired one, does not count', () => {
  assertNoName(wait(told(MADE, OLD), SHORT), /no file restore-copy-77 after 2 seconds/);
  const expired = { ...NEW, expired: true };
  assertNoName(wait(told(MADE, expired), SHORT), /no file restore-copy-77 after 2 seconds/);
  const border = wait(told(MADE, OLD, { ...NEW, created_at: STARTED }));
  assert.deepEqual([border.status, border.outputs], [0, ['name=restore-copy-77']], border.log);
});

test('a file that the step of the job has not uploaded is not taken', () => {
  for (const made of [null, 'skipped', 'failure', 'cancelled'])
    assertNoName(wait(told({ ...MADE, made }, NEW), SHORT), /no file restore-copy-77 after 2/);
  const waiting = { status: 'queued', started_at: null };
  assertNoName(wait(told(waiting, NEW), SHORT), /no file restore-copy-77 after 2 seconds/);
  const run = wait({ ...told(MADE, NEW), 'jobs-1.json': jobs(BUSY), 'jobs-2.json': jobs(BUSY) });
  assert.deepEqual([run.status, asked(run, '/jobs').length], [0, 3], run.log);
});

test('a longer name, or a second file, and nobody can tell which one is right: none is taken', () => {
  for (const tail of ['-zz', '.anything', '0', '-1']) {
    const longer = { ...NEW, name: `${NEW.name}${tail}`, created_at: '2026-12-20T02:10:00Z' };
    for (const list of [[longer], [longer, NEW], [{ ...longer, created_at: SINCE }, NEW]])
      assertNoName(wait(told(MADE, ...list)), /another file begins with restore-copy-77/);
  }
  assertNoName(wait(told(MADE, NEW, NEW)), /another file begins with restore-copy-77/);
  const shorter = wait(told(MADE, { ...NEW, name: 'restore-copy-7' }, NEW));
  assert.deepEqual(shorter.outputs, ['name=restore-copy-77'], shorter.log);
});

test('GitHub that fails or talks nonsense is asked again, and its words stay out', () => {
  for (const gh of [TELLTALE, 'echo "<html> db.example.com"']) {
    const run = runRestore('wait.sh', { env: { ...ASKING, SINCE, ...SHORT }, programs: { gh } });
    assertRed(run, /no file restore-copy-77 after 2 seconds/);
    assert.ok(run.calls.length > 2);
  }
});

test('a name that is no plain name is not handed on', () => {
  const NAME = 'restore-copy-77\non=true';
  assertNoName(wait(told(MADE, { ...NEW, name: NAME }), { NAME }), /name/);
});

test('SINCE must be a time as GitHub writes it, or an old file could pass', () => {
  for (const time of ['', 'yesterday', '2026-12-20 02:00']) {
    const run = wait(told(MADE, NEW), { SINCE: time });
    assertRed(run, /SINCE/);
    assert.deepEqual(run.calls, []);
  }
});
