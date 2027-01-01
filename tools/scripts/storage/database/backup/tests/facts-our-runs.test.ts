// Which runs count? Anybody may open a pull request from a branch called `develop` with a workflow
// of this name, and GitHub lists that run beside ours. If it counted, no real dump would be made,
// or the stranger's file would go to our stores.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { run as decide } from '../plan/cli.ts';
import { STEPS } from '../plan/index.ts';
import { daysAgo, gather, pageOf, read, run } from '../testing/github.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';

const OWN = 900;
const HOUR = 1 / 24;
const FORK = { event: 'pull_request', head_repository: { full_name: 'stranger/repo' } };

type Steps = Partial<Record<keyof typeof STEPS, string>>;
interface Listed {
  id: number;
  days: number;
  steps: Steps;
  over?: object;
}

const jobOf = ({ id, days, steps }: Listed): object => ({
  run_id: id,
  name: 'dump',
  conclusion: Object.values(steps).includes('failure') ? 'failure' : 'success',
  started_at: daysAgo(days),
  steps: (Object.keys(steps) as (keyof Steps)[]).map((key) => ({
    name: STEPS[key],
    conclusion: steps[key],
    completed_at: daysAgo(days),
  })),
});

const listed = (...all: Listed[]): ScriptRun => {
  const files = all.map((one) => [`jobs-${one.id}.json`, JSON.stringify({ jobs: [jobOf(one)] })]);
  const runs = all.map(({ id, days, over }) =>
    run(id, { created_at: daysAgo(days), run_started_at: daysAgo(days), ...over }),
  );
  const own = run(OWN, { status: 'in_progress', created_at: daysAgo(0) });
  return gather({
    'page-1.json': pageOf({ ...own, run_started_at: daysAgo(0) }, ...runs),
    [`jobs-${OWN}.json`]: '{"jobs":[]}',
    ...Object.fromEntries(files),
  });
};
const decided = (out: ScriptRun): string[] => {
  assert.equal(out.status, 0, out.log);
  return decide(join(out.folder, 'facts'), { RUN_ID: String(OWN), EVENT: 'schedule' });
};

const KEPT: Steps = { dump: 'success', github: 'success', minio: 'success' };
const ours: Listed = { id: 1, days: 50 * HOUR, steps: KEPT };
const failed: Steps = { dump: 'failure', github: 'skipped', minio: 'skipped' };

test('runs that a stranger made decide nothing: not a copy, not a file to send, not a try', () => {
  const alone = decided(listed(ours));
  assert.deepEqual([alone[0], alone[3]], ['action=dump', 'late=true']);
  const sent: Listed = { id: 666, days: 2 * HOUR, steps: { ...KEPT, minio: 'failure' } };
  const rows: [string, Listed[]][] = [
    ['a good copy', [{ ...sent, steps: KEPT }]],
    ['a file that a store missed', [sent]],
    ['three failed tries', [2, 3, 4].map((n) => ({ id: n, days: n * HOUR, steps: failed }))],
  ];
  const strangers: object[] = [
    FORK,
    { event: 'pull_request' },
    { head_repository: FORK.head_repository },
    { event: 'pull_request_target', head_repository: null },
  ];
  for (const [what, forged] of rows)
    for (const over of strangers) {
      const out = listed(ours, ...forged.map((one) => ({ ...one, over })));
      assert.deepEqual(decided(out), alone, `${what}, ${JSON.stringify(over)}`);
      assert.deepEqual(
        read(out).runs.map(({ id }) => id),
        [OWN, ours.id],
      );
    }
});

test('planned starts and starts by hand of our own repository count', () => {
  for (const event of ['schedule', 'workflow_dispatch']) {
    const out = listed({ ...ours, days: 2 * HOUR, over: { event } });
    assert.equal(decided(out)[0], 'action=none', event);
  }
});

test('an old run that was started again counts by its new start, not by its first day', () => {
  const again = { created_at: daysAgo(20) };
  assert.equal(decided(listed({ ...ours, days: 1 * HOUR, over: again }))[0], 'action=none');
  const old = listed({ ...ours, days: 9.1 }, { ...ours, id: 2, days: 8.9 });
  assert.deepEqual(
    read(old).runs.map(({ id }) => id),
    [OWN, 2],
  );
});
