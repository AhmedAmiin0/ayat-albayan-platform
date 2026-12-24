import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runSet } from '../testing/run-set.ts';

const MEMORY = '../../tools/scripts/storage/database-set/memory/memory.sh';
const PARTS = ['db', 'auth', 'rest', 'storage', 'gateway'].map((part) => `ayat-database-${part}-1`);
const NAMES = [...PARTS, 'realtime-dev.supabase-realtime'];
const linesOf = (rest: string): string => NAMES.map((name) => `${name} ${rest}`).join('\n');

const tell = (samples: string, states: string) =>
  runSet(MEMORY, {
    args: ['tell'],
    files: { 'samples.txt': samples },
    env: { SAMPLES: 'samples.txt' },
    docker: `case "$1" in ps) echo one ;; inspect) printf '%s\\n' '${states}' ;; esac`,
  });

test('tell: the table of all six parts, green when each is as it was started', () => {
  const { status, log } = tell(linesOf('50MiB / 1GiB'), linesOf('running false 0'));
  assert.equal(status, 0, log);
  assert.match(log, /\| \*\*all\*\* \| \*\*300\*\* \| \*\*3584\*\* \|/);
});

test('tell: red when one was killed, and when no sample was ever taken', () => {
  assert.equal(tell(linesOf('50MiB / 1GiB'), linesOf('running true 0')).status, 1);
  assert.equal(tell('', linesOf('running false 0')).status, 1);
});

test('tell: red when the watch ended early, for its numbers are those of an idle set', () => {
  const { status, log } = runSet(MEMORY, {
    args: ['tell'],
    files: { 'samples.txt': linesOf('50MiB / 1GiB') },
    env: { SAMPLES: 'samples.txt' },
    docker: `touch -d '10 minutes ago' "$TRIAL/samples.txt"
      case "$1" in ps) echo one ;; inspect) printf '%s\\n' '${linesOf('running false 0')}' ;; esac`,
  });
  assert.equal(status, 1);
  assert.match(log, /::error::the watch/);
});

test('watch: a sample each round, and one that fails does not end the watch', () => {
  const { status, calls } = runSet(MEMORY, {
    args: ['watch'],
    env: { SAMPLES: 'samples.txt', ROUNDS: '3' },
    docker: '[ "$(grep -c stats "$TRIAL/calls")" != 2 ]',
  });
  assert.equal(status, 0);
  assert.equal(calls.filter((call) => call.startsWith('stats --no-stream')).length, 3);
});
