// Docker ignores the number beside a fingerprint: only the program itself tells what it is.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANSWERS, GOOD, goodDocker, NUMBERS, runSet } from '../testing/run-set.ts';

const parts = Object.entries(NUMBERS);
const answerOf = new Map(Object.entries(ANSWERS));

test('after the start every running part tells its own number', () => {
  const { status, log } = runSet('start.sh');
  assert.equal(status, 0, log);
  assert.deepEqual(
    log.split('\n').filter((line) => parts.some(([part]) => line.startsWith(`${part} `))),
    parts.map(([part, number]) => `${part} ${number}`),
  );
});

for (const [part, number] of parts)
  test(`red when ${part} is not the version that versions.env names, or tells none`, () => {
    const right = answerOf.get(part) ?? '';
    for (const other of [`${number}9`, number.replace(/\.\d+$/, ''), '9.9.9', 'none', '']) {
      const docker = goodDocker({ [part]: right.replace(number, other) });
      const { status, log } = runSet('start.sh', { docker });
      assert.equal(status, 1, `${part}: ${other}`);
      assert.match(log, new RegExp(`::error::${part} .*versions\\.env`));
    }
    const docker = `case "$*" in *" exec -T ${part} "*) exit 1 ;; esac\n${GOOD}`;
    const silent = runSet('own-versions.sh', { docker });
    assert.equal(silent.status, 1);
    assert.match(silent.log, new RegExp(`::error::${part} says it is nothing`));
  });

test('each program is asked in its own words', () => {
  const { calls } = runSet('own-versions.sh');
  assert.deepEqual(
    calls.map((call) => / exec -T (.*)$/.exec(call)?.[1]),
    [
      'db postgres --version',
      'auth wget -qO- http://localhost:9999/health',
      'rest postgrest --version',
      'realtime cat /app/releases/start_erl.data',
      'storage wget -qO- http://storage:5000/version',
      'gateway envoy --version',
    ],
  );
});
