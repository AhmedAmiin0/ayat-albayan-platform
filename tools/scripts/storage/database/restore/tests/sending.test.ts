// sending.sh: tries on the restored rows the files that a person runs after a real loss.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { GOOD, PSQL } from '../testing/sending-trial.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const LOCAL = { TARGET_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' };
const sending = (more: Record<string, string> = {}, psql = PSQL, env = LOCAL): RestoreRun =>
  runRestore('sending.sh', { files: { ...GOOD, ...more }, env, programs: { psql } });

/** The answer number `at` with one line of it changed. */
const changed = (at: number, from: string, to: string): Record<string, string> => {
  const name = `check-${at}.txt`;
  const text = GOOD[name] ?? '';
  assert.ok(text.includes(from), `${name} has no ${from}`);
  return { [name]: text.replace(from, to) };
};

test('off twice, the switches back twice, then the worker, with a look after each', () => {
  const run = sending();
  assert.equal(run.status, 0, run.log);
  assert.deepEqual((run.file('steps') ?? '').trim().split('\n'), [
    'sending-check',
    ...['sending-off', 'sending-check', 'sending-off', 'sending-check'],
    ...['sending-on-switches', 'sending-check', 'sending-on-switches', 'sending-check'],
    ...['sending-on-worker', 'sending-check'],
  ]);
  assert.ok(run.calls.every((call) => call.includes('ON_ERROR_STOP=1')));
});

test('no number in the log: without the switches a total is the browsers that are signed in', () => {
  assert.match(sending().log, /^sending goes off and on again: [^\d]+\n$/);
});

test('switched off, nothing may be ready, open, free for a worker, or gone', () => {
  const rows: [Record<string, string>, RegExp][] = [
    [changed(2, 'ready|0', 'ready|1'), /something could still go out/],
    [changed(3, 'ready|0', 'ready|1'), /something could still go out/],
    [changed(2, 'switches|0', 'switches|1'), /a switch is still on/],
    [changed(2, 'switches|0', 'switches|none'), /a switch is still on/],
    [changed(2, 'lease|held', 'lease|free'), /a worker could still start/],
    [changed(2, 'kept|40 7 3', 'kept|39 7 3'), /rows were lost/],
    [changed(3, 'kept|40 7 3', 'kept|40 7 2'), /rows were lost/],
  ];
  for (const [files, sentence] of rows) assertRed(sending(files), sentence);
});

test('a second time off must remember what the first one did', () => {
  assertRed(sending({ 'off-2.txt': 'message|4\n' }), /second time/);
});

test('switched on, every value is as it was, and the worker waits for its own step', () => {
  const rows: [Record<string, string>, RegExp][] = [
    [changed(4, 'values|aa bb cc', 'values|aa bb cx'), /not as they were/],
    [changed(5, 'values|aa bb cc', 'values|ax bb cc'), /not as they were/],
    [changed(4, 'lease|held', 'lease|free'), /a worker could start too early/],
    [changed(6, 'lease|free', 'lease|held'), /no worker can start/],
    [changed(6, 'kept|40 7 3', 'kept|40 7 9'), /rows were lost/],
  ];
  for (const [files, sentence] of rows) assertRed(sending(files), sentence);
});

test('an answer without a line that is looked for is no green', () => {
  for (const line of ['kept|40 7 3\n', 'values|aa bb cc\n'])
    assertRed(sending(changed(1, line, '')), /answer/);
});

test('it never tries this on a database that is not local', () => {
  const run = runRestore('sending.sh', { files: GOOD, programs: { psql: PSQL } });
  assertRed(run, /only.*local/);
  assert.deepEqual(run.calls, []);
});

test('a file that fails is red without the words of the database', () => {
  assertRed(sending({}, TELLTALE), /sending-check\.sql.*3 error lines/);
  const failsOff = `case "$*" in *sending-off.sql) ${TELLTALE.replaceAll('\n', '; ')} ;; esac\n`;
  assertRed(sending({}, failsOff + PSQL), /sending-off\.sql/);
});
