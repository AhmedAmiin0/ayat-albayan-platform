// After three tries that gave no copy the plan waits before the next dump. The last good copy may
// then lie at GitHub alone for days, so a store that missed it still gets it: that costs no dump.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BackupFacts } from '../plan/index.ts';
import { verdict } from '../plan/index.ts';
import { ago, aRun, facts, SELF } from '../testing/plan.builder.ts';

const copy = (hours: number) => aRun(5).at(ago(hours)).dumped();
const tries = (count: number) =>
  [2, 6, 10].slice(0, count).map((hours) =>
    aRun(10 + hours)
      .at(ago(hours))
      .dumped('failure'),
  );
const refill = (hours: number) => aRun(20).at(ago(hours));

const asked = (read: BackupFacts): unknown[] => {
  const { action, run, stores, late } = verdict(read, SELF);
  return [action, run, stores, late];
};
const WAITS = ['none', null, [], true];

test('the last copy lies at GitHub and a store missed it: the store gets it while we wait', () => {
  const missed = copy(35).kept('github').failed('minio').failed('second');
  assert.deepEqual(asked(facts(missed, ...tries(3))), ['refill', 5, ['minio', 'second'], true]);
  const one = copy(26).kept('github', 'second').failed('minio');
  assert.deepEqual(asked(facts(one, ...tries(3))), ['refill', 5, ['minio'], false]);
});

test('as long as a dump may be tried, it is tried: it brings a newer file to every store', () => {
  const missed = copy(35).kept('github').failed('minio');
  assert.deepEqual(asked(facts(missed, ...tries(2))), ['dump', null, [], true]);
});

test('nothing to give, or nobody to give it to: the start only waits', () => {
  const rows: [string, BackupFacts][] = [
    ['no copy at all', facts(...tries(3))],
    ['every store has it', facts(copy(35).kept('github', 'minio'), ...tries(3))],
    ['GitHub did not keep it', facts(copy(35).kept('second').failed('minio'), ...tries(3))],
    [
      'a refill has brought it since',
      facts(copy(35).kept('github').failed('minio'), ...tries(3), refill(1).kept('minio')),
    ],
  ];
  for (const [why, read] of rows) assert.deepEqual(asked(read), WAITS, why);
});
