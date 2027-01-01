// db-backup.yml: the jobs `dump` and `restore` wait for a file of each other. A wrong name of a job
// or of a step would let them wait in vain, and nothing else would tell it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { RESTORE_JOB } from '../plan/index.ts';
import { jobOf, nameOf, stepOf, workflow } from '../testing/workflow/index.ts';

const LOCK = readFileSync(new URL('../test-lock.sh', import.meta.url), 'utf8');
const RUN = {
  $GITHUB_RUN_ID: '${{ github.run_id }}',
  $GITHUB_RUN_ATTEMPT: '${{ github.run_attempt }}',
};
const waits = jobOf(RESTORE_JOB).steps.filter(({ run }) => run.includes('/wait.sh'));

/** What test-lock.sh asks for. It is no step with `env` of its own, so its text is read. */
function askedByTheLock(): (string | undefined)[] {
  const [, job, step] = /JOB=(\w+) STEP="([^"]+)"/.exec(LOCK) ?? [];
  const named = /^name="(\S+)"$/m.exec(LOCK)?.[1] ?? '';
  return [
    job,
    step,
    Object.entries(RUN).reduce((text, [from, to]) => text.replace(from, to), named),
  ];
}

// GitHub lists a job under its display name, so with one the wait would look for a job in vain.
test('a wait asks for a job and for a step of it that really upload the file it names', () => {
  const lock = askedByTheLock();
  const asked = waits.map(({ env }) => [env.JOB, env.STEP, env.NAME]);
  assert.deepEqual(
    asked.map(([job]) => job),
    ['dump', 'dump'],
  );
  for (const [job = '', step = '', name] of [...asked, lock]) {
    assert.ok(job in workflow.jobs, job);
    assert.equal(jobOf(job).name, undefined, job);
    const { uses, with: given } = stepOf(job, step);
    assert.deepEqual([uses, given.name], ['actions/upload-artifact@v4', name]);
  }
  assert.deepEqual([lock[0], jobOf(RESTORE_JOB).name], [RESTORE_JOB, undefined]);
});

test('a wait says itself that its time is over: its step has the time for the last look', () => {
  assert.equal(waits.length, 2);
  for (const step of waits) {
    const seconds = (step['timeout-minutes'] ?? 0) * 60;
    assert.ok(seconds >= Number(step.env.LIMIT) + 110, nameOf(step));
  }
});
