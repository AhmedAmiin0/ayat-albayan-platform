// Step «Read the last runs»: GitHub may list a run that has just begun a little late. A list
// without the run that asks is read again before cli.ts refuses it and the start is lost.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asksFor, gather, GH, jobs, page, read, TWO } from '../testing/github.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';

const OWN = 900;
const LIST = 'workflows/db-backup.yml/runs';

/** The run that asks stands in the list from the `nth` time on that it is read. */
const listedAt = (nth: number, env: Record<string, string> = { RUN_ID: String(OWN) }): ScriptRun =>
  gather(
    { ...TWO, 'later.json': page(OWN, 12, 11), 'jobs-900.json': jobs(OWN) },
    env,
    `case "$*" in *${LIST}*) echo x >> lists; [ "$(wc -l < lists)" -lt ${nth} ] ||` +
      ` cp later.json page-1.json ;; esac\n${GH}`,
  );
const pauses = ({ calls }: ScriptRun): string[] =>
  calls.filter((call) => call.startsWith('sleep ') && call !== 'sleep 0');
const ids = (out: ScriptRun): number[] => read(out).runs.map(({ id }) => id);

test('the run that asks is in the list: it is read once, without a pause', () => {
  const out = listedAt(1);
  assert.deepEqual([out.status, asksFor(out, LIST).length, pauses(out)], [0, 1, []]);
  assert.deepEqual(ids(out), [OWN, 12, 11]);
});

test('not there yet: the list is read again after 15 seconds, three times in all', () => {
  for (const nth of [2, 3]) {
    const out = listedAt(nth);
    assert.equal(out.status, 0, out.log);
    assert.equal(asksFor(out, LIST).length, nth);
    assert.deepEqual(pauses(out), Array(nth - 1).fill('sleep 15'));
    assert.deepEqual(ids(out), [OWN, 12, 11], 'only the last list counts');
    assert.equal(read(out).jobs.length, 3);
  }
});

test('never there: the list is handed on without it, and cli.ts decides what that means', () => {
  const out = listedAt(4);
  assert.equal(out.status, 0, out.log);
  assert.equal(asksFor(out, LIST).length, 3);
  assert.deepEqual(pauses(out), ['sleep 15', 'sleep 15']);
  assert.deepEqual(ids(out), [12, 11]);
});

test('no run asks, or its number is only a part of another one', () => {
  const nobody: Record<string, string>[] = [{}, { RUN_ID: '' }];
  for (const env of nobody) {
    const out = listedAt(9, env);
    assert.deepEqual([out.status, asksFor(out, LIST).length, pauses(out)], [0, 1, []]);
  }
  assert.equal(asksFor(listedAt(9, { RUN_ID: '1' }), LIST).length, 3, '1 is not 11 or 12');
});
