// sending-check.sh: one sentence on the day of a loss, also about the real new project.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRestore, TARGET_URL } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const OFF = 'kept|40 7 3\nvalues|dd ee ff\nready|0\nswitches|0\nlease|held\n';
const FREE = OFF.replace('held', 'free');
const check = (args: readonly string[], answer: string): RestoreRun =>
  runRestore('sending-check.sh', {
    args,
    files: { 'answer.txt': answer },
    programs: { psql: 'cat "$TRIAL/answer.txt"' },
  });

test('held: nothing goes out and no worker starts; free: the worker may start', () => {
  for (const [state, answer, sentence] of [
    ['held', OFF, 'good: nothing goes out by itself, and no worker can start\n'],
    ['free', FREE, 'good: nothing goes out by itself, and the worker may start\n'],
  ] as const) {
    const run = check([state], answer);
    assert.deepEqual([run.status, run.log], [0, sentence]);
    assert.ok(run.calls[0]?.includes(TARGET_URL), 'it is for the real address as well');
  }
});

test('each of the three answers alone makes it red, in both states', () => {
  for (const [state, answer] of [
    ['held', OFF],
    ['free', FREE],
  ] as const) {
    assertRed(check([state], answer.replace('ready|0', 'ready|1')), /something could still go out/);
    for (const on of ['1', 'none'])
      assertRed(check([state], answer.replace('switches|0', `switches|${on}`)), /a switch is .*on/);
  }
  assertRed(check(['held'], FREE), /a worker could still start: run sending-off\.sql again/);
  assertRed(check(['free'], OFF), /no worker can start: run sending-on-worker\.sql/);
});

test('an answer that says nothing, or a database that does not answer, is not good', () => {
  for (const line of ['ready|0\n', 'switches|0\n', 'lease|held\n'])
    assertRed(check(['held'], OFF.replace(line, '')), /the answer of sending-check\.sql/);
  const silent = runRestore('sending-check.sh', { args: ['held'], programs: { psql: TELLTALE } });
  assertRed(silent, /sending-check\.sql did not run through.*3 error lines/);
});

test('without one of the two words it asks nothing', () => {
  for (const args of [[], ['off'], ['held|free']]) {
    const run = check(args, OFF);
    assertRed(run, /say held .* or free/);
    assert.deepEqual(run.calls, []);
  }
});
