// ci.yml job «check» is the required check: its script is red when a job it waits for failed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ci = new URL('../../../../.github/workflows/ci.yml', import.meta.url);
const [step] = parse(readFileSync(fileURLToPath(ci), 'utf8')).jobs.check.steps;

const GREEN = {
  CHANGES: 'success',
  CODE: 'true',
  VERIFY: 'success',
  GUARDS: 'success',
  REFACTOR: 'success',
  VERIFIED: 'false',
  IMAGE: 'skipped',
  SECRET_SCAN: 'success',
};

/** The step's exit code; a `run:` without a shell is `bash -e` on GitHub. */
function exitCode(event, results = {}) {
  const env = { PATH: process.env.PATH, GITHUB_EVENT_NAME: event, ...GREEN, ...results };
  return spawnSync('bash', ['-e', '-c', step.run], { env }).status;
}

test('the test knows every value the step reads', () => {
  assert.deepEqual(Object.keys(step.env).sort(), Object.keys(GREEN).sort());
});

const JOBS = ['CHANGES', 'VERIFY', 'GUARDS', 'REFACTOR', 'IMAGE', 'SECRET_SCAN'];
const BAD = JOBS.flatMap((job) => ['failure', 'cancelled'].map((result) => ({ [job]: result })));

for (const event of ['pull_request', 'push', 'workflow_dispatch']) {
  test(`${event}: all green is green, one failed or cancelled job is red`, () => {
    assert.equal(exitCode(event), 0);
    for (const results of BAD) {
      assert.equal(exitCode(event, results), 1, JSON.stringify(results));
    }
  });
}

test('a skipped refactor job is right on a push or a manual run, never on a pull request', () => {
  assert.equal(exitCode('push', { REFACTOR: 'skipped' }), 0);
  assert.equal(exitCode('workflow_dispatch', { REFACTOR: 'skipped' }), 0);
  assert.equal(exitCode('pull_request', { REFACTOR: 'skipped' }), 1);
});

test('a docs-only pull request is green, and still red when refactor failed', () => {
  const docs = { CODE: 'false', VERIFY: 'skipped', GUARDS: 'skipped' };
  assert.equal(exitCode('pull_request', docs), 0);
  assert.equal(exitCode('pull_request', { ...docs, REFACTOR: 'failure' }), 1);
});
