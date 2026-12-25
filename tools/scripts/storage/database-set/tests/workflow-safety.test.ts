// database-set.yml can lose nothing: no right, no secret, no address of a server.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { job, steps, stepWith, text, workflow } from '../testing/workflow.ts';

test('it may only read, and is given no secret, variable or environment', () => {
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.deepEqual(job, {
    'runs-on': 'ubuntu-24.04',
    'timeout-minutes': 25,
    // Without a shell named here a step has no pipefail: a red program before a pipe is green.
    defaults: { run: { shell: 'bash' } },
    permissions: {},
    outputs: {},
    needs: [],
  });
  assert.doesNotMatch(text, /\bsecrets\b|\bvars\b|github\.token|GITHUB_TOKEN|GH_TOKEN/);
  assert.equal(stepWith('actions/checkout').with['persist-credentials'], 'false');
});

test('one run a night, away from the minutes of the others', () => {
  assert.deepEqual(workflow.on.schedule, [{ cron: '41 22 * * *' }]);
  assert.ok('workflow_dispatch' in workflow.on);
  assert.deepEqual(workflow.concurrency, {
    group: 'database-set-${{ github.ref }}',
    'cancel-in-progress': true,
  });
});

test('a pull request that touches the set starts it, one that adds a migration does not', () => {
  assert.deepEqual(workflow.on.pull_request, {
    paths: [
      'deploy/database/**',
      'tools/scripts/storage/database-set/**',
      'tools/scripts/storage/database/restore/start.sh',
      'tools/scripts/env/write-local-env.mjs',
      'tools/scripts/env/local-status/**',
      'packages/db/supabase/config.toml',
      'e2e/tests/platform/database-set*',
      'e2e/support/platform/database-set*',
      '.github/actions/supabase-ports/**',
      '.github/workflows/database-set.yml',
    ],
  });
});

test('only the report of Playwright leaves the machine, with no recording of what was sent', () => {
  const uploads = steps.filter(({ uses }) => uses.startsWith('actions/upload-artifact'));
  assert.deepEqual(
    uploads.map((step) => step.with),
    [
      {
        name: 'playwright-report-database-set',
        path: 'e2e/playwright-report',
        'retention-days': '7',
      },
    ],
  );
});

test('it knows no address of a database but the one that the keys of this run hold', () => {
  assert.doesNotMatch(text, /postgres(?:ql)?:\/\/|supabase\.(?:co|com)|--linked|project-ref/);
  assert.match(
    stepWith('supabase db push').run,
    /DB_URL="\$\(jq -r '\.DB_URL[^']*' "\$RUNNER_TEMP\/set\/status\.json"\)"/,
  );
  assert.match(stepWith('supabase db push').run, /db push --yes --db-url "\$DB_URL"$/m);
});

test('the password of the database stands in no command line', () => {
  const { run } = stepWith('supabase db push');
  assert.match(run, /^export PGPASSWORD$/m);
  assert.match(run, /^DB_URL="\$\(jq -r '\.DB_URL \| sub\(":\[\^:@\/\]\+@"; "@"\)' /m);
});

test('the numbers in the summary are those that the running parts tell', () => {
  assert.match(stepWith('supabase services').run, /^ *deploy\/database\/own-versions\.sh$/m);
});
