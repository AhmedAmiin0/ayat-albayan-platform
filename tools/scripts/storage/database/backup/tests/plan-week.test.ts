// The size of about a week ago, read from the names of the last jobs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verdict } from '../plan/index.ts';
import { ago, aRun, facts, SELF } from '../testing/plan.builder.ts';

const DAY = 24;
const SECOND = 1 / 3600;
const sized = (id: number, days: number, mb: number | string) =>
  aRun(id)
    .at(ago(days * DAY))
    .withJob(`database size: ${mb} MB`);
const week = (...runs: ReturnType<typeof sized>[]) => verdict(facts(...runs), SELF).week;

test('the size closest to seven days ago, with its age in whole hours', () => {
  assert.deepEqual(week(sized(1, 7, 173)), { mb: 173, hours: 168 });
  const near = [sized(1, 8, 170), sized(2, 7.25, 171), sized(3, 6.5, 172), sized(4, 1, 180)];
  assert.deepEqual(week(...near), { mb: 171, hours: 174 });
  assert.deepEqual(week(...near.toReversed()), { mb: 171, hours: 174 });
  assert.deepEqual(week(sized(1, 7 + 0.4 / DAY, 173)), { mb: 173, hours: 168 });
});

test('younger than 6 days or older than 9 says nothing about a week', () => {
  const rows: [number, number | undefined][] = [
    [6, 144],
    [6 - SECOND / DAY, undefined],
    [9, 216],
    [9 + SECOND / DAY, undefined],
    [0.2, undefined],
  ];
  for (const [days, hours] of rows)
    assert.equal(week(sized(1, days, 150))?.hours, hours, `${String(days)} days`);
});

test('a name without a number, or another job, is no size', () => {
  for (const mb of ['unknown', "${{ needs.dump.outputs.mb || 'unknown' }}", ''])
    assert.equal(week(sized(1, 7, mb)), null, mb);
  const old = aRun(1)
    .at(ago(7 * DAY))
    .dumped()
    .kept('github', 'minio');
  assert.equal(week(old), null, 'the old workflow had no such job');
  for (const name of ['old database size: 150 MB', 'database size: 150 MB more'])
    assert.equal(week(old.withJob(name)), null, name);
});

test('a run without a number does not hide its neighbour', () => {
  assert.deepEqual(week(sized(1, 7, 'unknown'), sized(2, 8, 160)), { mb: 160, hours: 192 });
});

test('a job that never started has no age', () => {
  const read = facts(sized(1, 7, 160));
  const jobs = read.jobs.map((job) => ({ ...job, started_at: null }));
  assert.equal(verdict({ ...read, jobs }, SELF).week, null);
});
