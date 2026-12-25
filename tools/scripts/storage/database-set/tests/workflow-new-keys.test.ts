// The second round of database-set.yml: the same specs with no key of the old kind.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indexOf, steps, stepWith } from '../testing/workflow.ts';

const NEW = '${{ runner.temp }}/set/status-new.json';
const second = steps.flatMap((step, at) => (step.env.SUPABASE_STATUS_FILE === NEW ? [at] : []));
const [settings = -1, journeys = -1] = second;

test('it begins when the first round is proven and ends before the set is changed', () => {
  assert.equal(second.length, 2);
  const order = [
    indexOf('ran/cli.ts'),
    settings,
    indexOf('api-ready.sh'),
    journeys,
    indexOf('ran-new.json"'),
    indexOf('deploy/database/update.sh'),
  ];
  assert.deepEqual(
    order,
    order.toSorted((a, b) => a - b),
  );
  assert.equal(new Set(order).size, order.length);
});

test('the four files are written anew, so no app keeps a key of the first round', () => {
  assert.equal(steps.at(settings)?.run, 'pnpm env:local');
});

test('the same specs in the same way as the first time, with a report of their own', () => {
  const first = stepWith('playwright test');
  assert.equal(steps.at(journeys)?.run, first.run);
  assert.deepEqual(steps.at(journeys)?.env, {
    ...first.env,
    SUPABASE_STATUS_FILE: NEW,
    PLAYWRIGHT_JSON_OUTPUT_FILE: '${{ runner.temp }}/ran-new.json',
  });
  assert.equal(
    steps.at(journeys + 1)?.run,
    stepWith('ran/cli.ts').run.replace('/ran.json"', '/ran-new.json"'),
  );
});
