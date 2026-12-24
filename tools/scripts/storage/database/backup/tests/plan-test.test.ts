// Which new copy is restored and compared? The first of each week, and after a red test the next
// one, until a test is green: a copy that nobody has restored is only a hope.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Self } from '../plan/index.ts';
import { STEPS, verdict } from '../plan/index.ts';
import { ago, aRun, facts, SELF } from '../testing/plan.builder.ts';

type Run = ReturnType<typeof aRun>;

const HOUR = 3_600_000;
/** 24 December 2026, 01:30 UTC, is a Thursday: the week began on Sunday the 20th. */
const SUNDAY = Date.parse('2026-12-20T00:00:00Z');
const at = (time: number): string => new Date(time).toISOString();
const old = aRun(1).at(ago(26)).dumped().kept('github');
const PERSON: Self = { ...SELF, event: 'workflow_dispatch' };

const isTestDay = (runs: Run[], self: Self = SELF): boolean => verdict(facts(...runs), self).test;
const testedAt = (time: number): Run => aRun(2).at(at(time)).tested();

test('the first new copy since Sunday is tested; after a green test no other one that week', () => {
  assert.equal(isTestDay([old]), true, 'never tested');
  assert.equal(isTestDay([old, testedAt(SUNDAY - 1000)]), true, 'tested on Saturday night');
  assert.equal(isTestDay([old, testedAt(SUNDAY)]), false, 'tested when Sunday began');
  assert.equal(isTestDay([old, testedAt(SUNDAY + 30 * HOUR)]), false);
});

test('the week begins on Sunday at 00:00 UTC, and a Sunday belongs to its own week', () => {
  const saturday = testedAt(SUNDAY - 5 * HOUR);
  const rows: [string, number, boolean][] = [
    ['Saturday, the last second', SUNDAY - 1000, false],
    ['Sunday, the first moment', SUNDAY, true],
    ['Sunday evening', SUNDAY + 21 * HOUR, true],
    ['the next Saturday', SUNDAY + 7 * 24 * HOUR - 1, true],
  ];
  for (const [why, now, expected] of rows)
    assert.equal(isTestDay([saturday], { ...PERSON, now }), expected, why);
  const sunday = testedAt(SUNDAY + 2 * HOUR);
  const next = (now: number): boolean => isTestDay([sunday], { ...PERSON, now });
  assert.deepEqual([next(SUNDAY + 7 * 24 * HOUR - 1), next(SUNDAY + 7 * 24 * HOUR)], [false, true]);
});

test('a new year does not begin a new week', () => {
  const now = Date.parse('2027-01-01T03:00:00Z');
  const tested = (time: string): Run => aRun(2).at(time).tested();
  assert.equal(isTestDay([tested('2026-12-27T05:00:00Z')], { ...PERSON, now }), false);
  assert.equal(isTestDay([tested('2026-12-26T23:59:59Z')], { ...PERSON, now }), true);
});

test('without a new dump there is nothing to test, also when a person asks for a test', () => {
  const fresh = aRun(1).at(ago(3)).dumped().kept('github');
  const wants = { ...SELF, restoreTest: true };
  assert.deepEqual([isTestDay([fresh]), isTestDay([fresh], wants)], [false, false]);
  const behind = fresh.failed('minio');
  const refill = verdict(facts(behind), wants);
  assert.deepEqual([refill.action, refill.test], ['refill', false]);
});

test('a person can ask for one more; a start by hand without the tick follows the week', () => {
  const tested = testedAt(SUNDAY + HOUR);
  assert.equal(isTestDay([tested], { ...PERSON, restoreTest: true }), true);
  assert.equal(isTestDay([tested], PERSON), false);
  assert.equal(isTestDay([], PERSON), true);
});

test('a red, stopped or running test is none: the next dump tries again', () => {
  const rows: [string, Run][] = [
    ['the comparison was red', aRun(2).at(ago(3)).tested('failure')],
    ['green so far, red after it', aRun(2).at(ago(3)).tested('success', 'failure')],
    ['stopped after it', aRun(2).at(ago(3)).tested('success', 'cancelled')],
    ['still running', aRun(2).at(ago(3)).tested('success', null)],
    ['the comparison has no end', aRun(2).at(ago(3)).tested(null, 'success')],
  ];
  for (const [why, run] of rows) assert.equal(isTestDay([old, run]), true, why);
});

test('switched off, the job is green without a comparison: that is no test', () => {
  assert.equal(isTestDay([old, aRun(2).at(ago(3)).tested('skipped', 'success')]), true);
  assert.equal(isTestDay([old, aRun(2).at(ago(3)).withJob('restore')]), true);
});

test('any attempt of a run counts, also one of the run that asks', () => {
  const own = aRun(SELF.run).created(at(SUNDAY - 9 * HOUR));
  const first = facts(old, own.tested());
  const second = facts(old, aRun(SELF.run).tested('failure'));
  const both = { ...first, jobs: [...first.jobs, ...second.jobs] };
  assert.equal(verdict(both, SELF).test, false);
});

test('only the job «restore» of a listed run is asked', () => {
  const read = facts(old, testedAt(SUNDAY + HOUR));
  const runs = read.runs.filter(({ id }) => id !== 2);
  assert.equal(verdict(read, SELF).test, false);
  assert.equal(verdict({ ...read, runs }, SELF).test, true, 'a run that is not ours');
  const elsewhere = read.jobs.map((job) => (job.name === 'restore' ? { ...job, name: 'x' } : job));
  assert.equal(verdict({ ...read, jobs: elsewhere }, SELF).test, true, 'a job of another name');
});

test('the step is found by exactly its name', () => {
  assert.equal(STEPS.compare, 'Compare the restored copy');
  const read = facts(old, testedAt(SUNDAY + HOUR));
  const renamed = read.jobs.map((job) => ({
    ...job,
    steps: job.steps.map((step) =>
      step.name === STEPS.compare ? { ...step, name: 'Compare it' } : step,
    ),
  }));
  assert.equal(verdict({ ...read, jobs: renamed }, SELF).test, true);
});

test('six starts a day for four weeks: one test a week, and one a day while it is red', () => {
  const played = (red: (day: number) => boolean): number[] => {
    const runs: Run[] = [];
    const days: number[] = [];
    for (let start = 0; start < 6 * 28; start += 1) {
      const now = SUNDAY + start * 4 * HOUR + 17 * 60_000;
      const plan = verdict(facts(...runs), { ...SELF, now });
      const day = Math.floor(start / 6);
      const run = aRun(start + 1).at(at(now + 5 * 60_000));
      const dumped = run.dumped().kept('github');
      if (plan.test) days.push(day);
      if (plan.action === 'dump')
        runs.push(plan.test ? dumped.tested(red(day) ? 'failure' : 'success') : dumped);
    }
    return days;
  };
  assert.deepEqual(
    played(() => false),
    [0, 7, 14, 21],
  );
  assert.deepEqual(
    played((day) => day < 3),
    [0, 1, 2, 3, 7, 14, 21],
  );
});
