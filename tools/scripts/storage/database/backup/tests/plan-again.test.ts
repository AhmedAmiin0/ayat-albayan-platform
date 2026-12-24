// A run that a person starts again keeps its number and its first day, and does its work once more.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verdict } from '../plan/index.ts';
import { ago, aRun, facts, SELF } from '../testing/plan.builder.ts';

const good = (id: number, hours: number) =>
  aRun(id).at(ago(hours)).dumped().kept('github', 'minio', 'second');

test('the time of the steps counts, not the order of the runs: an old one may run again', () => {
  const again = good(1, 5).created(ago(90));
  for (const read of [facts(again, good(2, 60)), facts(good(2, 60), again)])
    assert.equal(verdict(read, SELF).action, 'none');
  const plan = verdict(facts(good(1, 26).created(ago(90)), good(3, 40)), SELF);
  assert.deepEqual([plan.action, plan.late], ['dump', false], 'dumped 26 hours ago, not 40');
});

test('a run that is started again as a whole counts the copy it has made before', () => {
  const own = aRun(SELF.run).at(ago(7)).dumped();
  const had = (run: typeof own): unknown[] => {
    const { action, run: from, late } = verdict(facts(run, good(1, 31)), SELF);
    return [action, from, late];
  };
  assert.deepEqual(had(own.kept('github', 'minio')), ['none', null, false]);
  assert.deepEqual(had(own.kept('github').failed('minio')), ['refill', SELF.run, false]);
  assert.deepEqual(had(aRun(SELF.run).at(ago(0)).going()), ['dump', null, true], 'none so far');
});
