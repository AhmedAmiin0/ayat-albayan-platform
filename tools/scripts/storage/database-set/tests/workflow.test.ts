// database-set.yml, the proof of every night: its order is the one in which a missing live part
// cannot go by unseen.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ROOT } from '../testing/set.ts';
import { env, indexOf, readWorkflow, steps, stepWith, text } from '../testing/workflow.ts';

const specsIn = (words: string): string[] => words.match(/[\w.-]+\.spec\.ts/g) ?? [];
const OWN = ['database-set.api.spec.ts', 'database-set-live.api.spec.ts'];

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
    'memory.sh" tell',
    'check.sh" kept',
    'compose -p ayat-database logs',
    'Stop the set',
  ].map(indexOf);
  assert.deepEqual(
    order,
    order.toSorted((a, b) => a - b),
  );
});

test('the journeys are the smoke set of ci.yml, the specs of the set come on top', () => {
  const smoke = specsIn(
    readWorkflow('ci.yml').split('if [ "$SHARD" = single ]')[1]?.split('else')[0] ?? '',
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
  assert.doesNotMatch(text, /\|\|\s*(true|:|exit 0|echo)/);
  const conditions = steps.filter((step) => step.if).map((step) => [step.name, step.if]);
  assert.deepEqual(conditions, [
    ['Install the browser (only on a cache miss)', "steps.pw-cache.outputs.cache-hit != 'true'"],
    ['Logs of the parts', 'failure()'],
    ['Playwright report', 'failure()'],
    ['Stop the set', 'always()'],
  ]);
});

test('the same numbers change no part, and the rows outlive the containers', () => {
  const { run } = stepWith('update.sh');
  assert.match(run, /before="\$\(docker ps -q \| sort\)"\ndeploy\/database\/update\.sh\n/);
  assert.match(
    run,
    /\[ "\$\(docker ps -q \| sort\)" = "\$before" \] \|\| \{ echo "::error::[^"]+"; exit 1; \}$/m,
  );
  assert.match(
    stepWith('check.sh" kept').run,
    /^deploy\/database\/stop\.sh\ndeploy\/database\/start\.sh\n"\$SET_TOOLS\/check\.sh" kept$/m,
  );
});
