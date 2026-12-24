// `check.sh papers`: the report that waited in the copy gets its PDF, and nobody is told again.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCAL_URL, runRestore } from '../run-restore.ts';
import type { RestoreRun } from '../run-restore.types.ts';

const papers = (answer: string): RestoreRun =>
  runRestore('testing/check.sh', {
    args: ['papers'],
    env: { TARGET_URL: LOCAL_URL },
    programs: { psql: `echo '${answer}'` },
  });

test('good: the worker will find the one report that waited, and it is quiet', () => {
  const run = papers('1|1');
  assert.equal(run.status, 0, run.log);
});

test('red: it is lost, asked twice, or its family would be told again', () => {
  for (const answer of ['0|0', '2|2', '1|0', '']) {
    const run = papers(answer);
    assert.equal(run.status, 1, run.log);
    assert.match(run.log, /the report that waited in the copy/);
  }
});
