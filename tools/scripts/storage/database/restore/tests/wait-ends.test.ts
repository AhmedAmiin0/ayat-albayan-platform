// wait.sh: what it means when the other job ends without the file, and which attempt is meant.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed } from '../testing/telltale.ts';
import { artifacts, DONE, jobs, LEFT_OUT, MADE, MINE, NEW } from '../testing/wait-trial.ts';
import { OLD, SHORT, SINCE, theRun, told, wait, waitAsking } from '../testing/wait-trial.ts';

const OFF = { OFF: 'the nightly copy is switched off, so there is nothing to test' };
const FOUND = [0, ['name=restore-copy-77']];
const EARLIER = '2026-12-20T01:59:59Z';
const looks = (run: RestoreRun): string[] =>
  run.calls
    .filter((call) => call.startsWith('gh '))
    .map((call) => /\/(jobs|artifacts)/.exec(call)?.[1] ?? 'run');

test('switched off: the step was left out and the job is green, so this one is green too', () => {
  const run = wait(told(LEFT_OUT, MINE), OFF);
  assert.equal(run.status, 0, run.log);
  assert.equal(run.log, `::notice::${OFF.OFF} (docs/backups.md)\n`);
  assert.deepEqual(run.outputs, []);
});

test('the copy was made but the list is a look behind: it is looked for again, never «off»', () => {
  const run = wait({ ...told(DONE, NEW), 'list-1.json': artifacts(MINE) }, OFF);
  assert.deepEqual([run.status, run.outputs], FOUND, run.log);
  assert.doesNotMatch(run.log, /switched off/);
  const never = wait(told(DONE, MINE), { ...OFF, ...SHORT });
  assertRed(never, /no file restore-copy-77 after 2 seconds/);
  assert.ok(looks(never).length > 2);
});

test('a job that failed after its upload has made its file all the same', () => {
  const failed = { ...DONE, conclusion: 'failure' };
  const run = wait({ ...told(failed, NEW), 'list-1.json': artifacts() }, OFF);
  assert.deepEqual([run.status, run.outputs], FOUND, run.log);
});

test('the other job ended without its upload: red after one last look, also with a word for off', () => {
  for (const conclusion of ['failure', 'cancelled', 'timed_out', 'skipped', null])
    for (const made of ['skipped', 'failure', 'cancelled', null]) {
      const run = wait(told({ ...DONE, conclusion, made }, MINE), OFF);
      assertRed(run, /the job «dump» has ended without a file restore-copy-77/);
      assert.deepEqual([run.outputs, looks(run)], [[], ['jobs', 'artifacts']]);
    }
});

test('green, but the step is not known or not green: that is not «switched off»', () => {
  for (const made of ['failure', 'cancelled', null]) {
    const run = wait(told({ ...DONE, made }, MINE), OFF);
    assertRed(run, /the job «dump» has ended without a file restore-copy-77/);
  }
});

test('only this job was started again: the file of the attempt before is locked for a lost key', () => {
  const before = { ...DONE, started_at: EARLIER };
  for (const files of [[OLD], [NEW], [{ ...OLD, expired: true }, MINE], []]) {
    const run = wait(told(before, ...files), OFF);
    assertRed(run, /restore-copy-77 is from an earlier attempt: press Run workflow/);
    assert.deepEqual(run.outputs, []);
  }
});

test('everything was started again: the file of the attempt before does not end the wait', () => {
  const run = wait({ ...told(DONE, NEW, OLD), 'list-1.json': artifacts(OLD) }, OFF);
  assert.deepEqual([run.status, run.outputs], FOUND, run.log);
});

test('a green job without the file is red when nobody said what that means', () => {
  assertRed(wait(told(LEFT_OUT, MINE)), /the job «dump» has ended without a file/);
});

test('an answer that does not come is no empty list: it is asked again, not called off', () => {
  for (const answer of ['', '{"message":"busy"}', '<html>'])
    for (const kind of ['list-1.json', 'jobs-1.json']) {
      const run = wait({ ...told(DONE, NEW), [kind]: answer }, OFF);
      assert.deepEqual([run.status, run.outputs], FOUND, run.log);
    }
});

test('the red line says what the file is, when it is told', () => {
  const WHAT = { WHAT: 'the names of the saved keys are missing' };
  assertRed(wait(told(LEFT_OUT, MINE), WHAT), /: the names of the saved keys are missing \(/);
  const late = wait(told(MADE, MINE), { ...WHAT, ...SHORT });
  assertRed(late, /after 2 seconds: the names of the saved keys are missing \(/);
});

test('without SINCE GitHub tells when this attempt began, once', () => {
  const run = waitAsking({ ...told(DONE, OLD, NEW), 'run-last.json': theRun(SINCE) });
  assert.deepEqual([run.status, run.outputs], FOUND, run.log);
  assert.equal(looks(run).filter((what) => what === 'run').length, 1);
  const before = { ...told({ ...DONE, started_at: EARLIER }, NEW), 'run-last.json': theRun(SINCE) };
  assertRed(waitAsking(before), /from an earlier attempt/);
});

test('GitHub does not tell the start, or something else: it is asked again, never guessed', () => {
  const answers = { 'run-1.json': '', 'run-2.json': '{}', 'run-last.json': theRun(SINCE) };
  const run = waitAsking({ ...told(MADE, NEW), ...answers });
  assert.deepEqual([run.status, run.outputs], FOUND, run.log);
  for (const answer of ['', '{}', theRun('today')]) {
    const files = { 'jobs-last.json': jobs(MADE), 'list-last.json': artifacts(NEW) };
    const never = waitAsking({ ...files, 'run-last.json': answer }, SHORT);
    assertRed(never, /no file restore-copy-77 after 2 seconds/);
    assert.deepEqual(never.outputs, []);
  }
});
