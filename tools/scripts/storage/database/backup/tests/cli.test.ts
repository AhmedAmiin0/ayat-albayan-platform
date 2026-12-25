// Step «Decide»: what the workflow reads from the plan, and that a broken history stops the run.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { run } from '../plan/cli.ts';
import type { BackupFacts } from '../plan/index.ts';
import { ago, aRun, facts, SELF } from '../testing/plan.builder.ts';

const ENV = { RUN_ID: String(SELF.run), EVENT: SELF.event, NOW: ago(0) };
const own = aRun(SELF.run).at(ago(0)).going();
const missed = aRun(5).at(ago(8)).dumped().kept('github').failed('minio').failed('second');

function gathered(read: Partial<Record<keyof BackupFacts, unknown>>): string {
  const dir = mkdtempSync(join(tmpdir(), 'backup-plan-'));
  for (const [name, value] of Object.entries(read))
    writeFileSync(join(dir, `${name}.json`), JSON.stringify(value));
  return dir;
}

const command = (dir: string, env: Record<string, string>) =>
  spawnSync(process.execPath, [fileURLToPath(new URL('../plan/cli.ts', import.meta.url)), dir], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, ...env },
  });

test('a refill names the run and its stores, and empty values stay empty', () => {
  assert.deepEqual(run(gathered(facts(own, missed)), ENV), [
    'action=refill',
    'run=5',
    'stores=minio second',
    'late=false',
    'test=false',
    'week_mb=',
    'week_hours=',
    'reason=the newest good copy, 8 h old, is missing at MinIO and the second company:' +
      ' the same file goes there',
  ]);
});

test('a dump hands on the size of a week ago, and whether it comes late', () => {
  const week = aRun(1).at(ago(170)).dumped().kept('minio').withJob('database size: 173 MB');
  assert.deepEqual(run(gathered(facts(own, week)), ENV), [
    'action=dump',
    'run=',
    'stores=',
    'late=true',
    'test=true',
    'week_mb=173',
    'week_hours=170',
    'reason=the newest good copy, 170 h old, is no longer fresh: a new dump is made',
  ]);
});

test('the command prints one line for each output, by the clock when no time is given', () => {
  const out = command(gathered(facts(own, missed)), { RUN_ID: ENV.RUN_ID, EVENT: ENV.EVENT });
  assert.equal(out.status, 0, out.stderr);
  const keys = out.stdout
    .trimEnd()
    .split('\n')
    .map((line) => line.split('=')[0]);
  const wanted = ['action', 'run', 'stores', 'late', 'test', 'week_mb', 'week_hours', 'reason'];
  assert.deepEqual(keys, wanted);
});

test('the tick for a restore test: true asks for one, false and empty leave it to the week', () => {
  const tested = facts(own, aRun(5).at(ago(8)).dumped().kept('github').tested());
  const answer = (RESTORE_TEST?: string): string | undefined => {
    const env = { ...ENV, EVENT: 'workflow_dispatch', RESTORE_TEST };
    return run(gathered(tested), env).find((line) => line.startsWith('test='));
  };
  assert.deepEqual(
    [answer('true'), answer('false'), answer(''), answer()],
    ['test=true', 'test=false', 'test=false', 'test=false'],
  );
});

test('a history or an environment of the wrong shape stops the run and hands nothing on', () => {
  const good = facts(own, missed);
  const rows: [string, Partial<Record<keyof BackupFacts, unknown>>, Record<string, string>][] = [
    ['no jobs file', { runs: good.runs }, ENV],
    ['an answer that is no list', { ...good, runs: { message: 'Not Found' } }, ENV],
    [
      'a job without steps',
      { ...good, jobs: [{ run_id: 5, name: 'dump', started_at: null }] },
      ENV,
    ],
    ['a time that is no time', { ...good, runs: [{ ...good.runs[0], created_at: 'today' }] }, ENV],
    [
      'a run that no start of ours made',
      { ...good, runs: [...good.runs, { ...good.runs[1], id: 6, event: 'pull_request' }] },
      ENV,
    ],
    ['no run id', good, { ...ENV, RUN_ID: '' }],
    ['an event that never starts a copy', good, { ...ENV, EVENT: 'push' }],
    ['a clock that is no time', good, { ...ENV, NOW: 'now' }],
    ['a tick that is none', good, { ...ENV, RESTORE_TEST: 'yes' }],
  ];
  for (const [why, read, env] of rows) {
    const out = command(gathered(read), env);
    assert.notEqual(out.status, 0, why);
    assert.equal(out.stdout, '', why);
  }
});

test('a planned run stops when the list does not name it: that list is wrong', () => {
  for (const read of [facts(), facts(missed)])
    assert.throws(() => run(gathered(read), ENV), /this run is not in the list/);
  const person = { ...ENV, EVENT: 'workflow_dispatch' };
  assert.equal(run(gathered(facts()), person)[0], 'action=dump', 'a person may start any branch');
});
