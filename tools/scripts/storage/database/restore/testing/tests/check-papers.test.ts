// `check.sh papers`: the report that waited in the copy gets its PDF, and so does one that had
// failed when a person asks again; nobody is told again. Work of a kind no list names has ended.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCAL_URL, runRestore } from '../run-restore.ts';
import type { RestoreRun } from '../run-restore.types.ts';

const ENDED = 'stopped|restored';

/** The open items and the quiet ones among them, before and after a person asks again. */
const papers = (before: string, after: string, other = ENDED): RestoreRun =>
  runRestore('testing/check.sh', {
    args: ['papers'],
    env: { TARGET_URL: LOCAL_URL },
    programs: { psql: `printf '%s\\n' '${before}' '${after}' '${other}'` },
  });

test('good: the report that waited is found, then the failed one too, and both are quiet', () => {
  const run = papers('1|1', '2|2');
  assert.equal(run.status, 0, run.log);
  assert.match(run.calls.join(), /testing\/papers\.sql/);
});

test('red: one is lost, asked twice, or its family would be told again', () => {
  const answers = [
    ['0|0', '1|1'],
    ['2|2', '3|3'],
    ['1|0', '2|1'],
    ['1|1', '1|1'],
    ['1|1', '2|1'],
    ['', ''],
  ] as const;
  for (const [before, after] of answers) {
    const run = papers(before, after);
    assert.equal(run.status, 1, run.log);
    assert.match(run.log, /a report is lost, asked twice/);
  }
});

test('red: other work of the copy would go on, or is gone', () => {
  for (const other of ['open|', 'done|', '']) {
    const run = papers('1|1', '2|2', other);
    assert.equal(run.status, 1, run.log);
    assert.match(run.log, /other work would go on/);
  }
});
