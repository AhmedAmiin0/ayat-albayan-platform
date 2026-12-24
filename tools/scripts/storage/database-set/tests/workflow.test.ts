// database-set.yml, the proof of every night: it can lose nothing, and its order is the one in
// which a missing live part cannot go by unseen.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { workflowSchema } from '../../database/backup/testing/workflow/workflow.schemas.ts';
import { ROOT } from '../testing/set.ts';

const read = (file: string): string => readFileSync(`${ROOT}.github/workflows/${file}`, 'utf8');
const text = read('database-set.yml');
const workflow = workflowSchema.parse(parse(text));
const { steps, env, ...job } = workflow.jobs.night ?? assert.fail('no job «night»');
const indexOf = (part: string): number => {
  const at = steps.findIndex(({ run, uses }) => run.includes(part) || uses.includes(part));
  assert.notEqual(at, -1, part);
  return at;
};
const stepWith = (part: string) => steps[indexOf(part)] ?? assert.fail(part);
const specsIn = (words: string): string[] => words.match(/[\w.-]+\.spec\.ts/g) ?? [];
const OWN = ['database-set.api.spec.ts', 'database-set-live.api.spec.ts'];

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
      'e2e/support/platform/database-set.ts',
      '.github/actions/supabase-ports/**',
      '.github/workflows/database-set.yml',
    ],
  });
});

test('the parts and live messages stand before the migrations, the checks before the journeys', () => {
  const order = [
    'actions/checkout',
    'supabase-ports',
    'pnpm i --frozen-lockfile',
    'pnpm turbo build --filter=e2e^...',
    'keys/cli.ts',
    'memory.sh" watch',
    'deploy/database/start.sh',
    'supabase db push',
    'check.sh" live',
    'check.sh" doors',
    'pnpm env:local',
    'playwright test',
    'ran/cli.ts',
    'deploy/database/update.sh',
    'check.sh" kept',
    'memory.sh" tell',
    'compose -p ayat-database logs',
    'deploy/database/stop.sh',
  ].map(indexOf);
  assert.deepEqual(
    order,
    order.toSorted((a, b) => a - b),
  );
});

test('the journeys are the smoke set of ci.yml, the specs of the set come on top', () => {
  const smoke = specsIn(
    read('ci.yml').split('if [ "$SHARD" = single ]')[1]?.split('else')[0] ?? '',
  );
  assert.equal(smoke.length, 8);
  assert.deepEqual(specsIn(env.SPECS ?? ''), [...smoke, ...OWN]);
  const present = readdirSync(`${ROOT}e2e/tests/platform`);
  assert.ok(OWN.every((file) => present.includes(file)));
});

test('Playwright runs without turbo, which would drop the name that switches the own specs on', () => {
  const { run, env: given } = stepWith('playwright test');
  assert.match(
    run,
    /pnpm --filter e2e exec playwright test --project=desktop --trace off .*\$SPECS/s,
  );
  assert.equal(given.SUPABASE_STATUS_FILE, '${{ runner.temp }}/set/status.json');
  assert.equal(stepWith('env:local').env.SUPABASE_STATUS_FILE, given.SUPABASE_STATUS_FILE);
  assert.equal(given.E2E_LINES, 'single');
  assert.match(stepWith('ran/cli.ts').run, /ran\/cli\.ts "\$RUNNER_TEMP\/ran\.json" \$SPECS/);
});

test('no step may fail in silence; the end runs always, the logs only on red', () => {
  assert.ok(steps.every((step) => !step['continue-on-error']));
  assert.doesNotMatch(text, /\|\| true/);
  const conditions = steps.filter((step) => step.if).map((step) => [step.name, step.if]);
  assert.deepEqual(conditions, [
    ['Install the browser (only on a cache miss)', "steps.pw-cache.outputs.cache-hit != 'true'"],
    ['Logs of the parts', 'failure()'],
    ['Playwright report', 'failure()'],
    ['Stop the set', 'always()'],
  ]);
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
    /DB_URL="\$\(jq -r \.DB_URL "\$RUNNER_TEMP\/set\/status\.json"\)"/,
  );
  assert.match(stepWith('supabase db push').run, /db push --yes --db-url "\$DB_URL"$/m);
});
