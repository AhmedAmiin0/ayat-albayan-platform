// wait.sh: one job waits for the file that another job of the same run makes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

interface Artifact {
  name: string;
  created_at: string;
  expired?: boolean;
}

const SINCE = '2026-12-20T02:00:00Z';
const ENV = {
  REPO: 'owner/name',
  RUN_ID: '77',
  PREFIX: 'restore-copy-',
  JOB: 'dump',
  LIMIT: '600',
  PAUSE: '0.05',
  SINCE,
};
// bash counts the seconds of the clock, so the first of them can be over after a moment.
const SHORT = { LIMIT: '2' };
const NEW: Artifact = { name: 'restore-copy-77', created_at: '2026-12-20T02:09:00Z' };
const OLD: Artifact = { name: 'restore-copy-76', created_at: '2026-12-20T01:59:59Z' };
const MINE: Artifact = { name: 'restore-key-77', created_at: '2026-12-20T02:01:00Z' };

const artifacts = (...found: Artifact[]): string =>
  JSON.stringify({ artifacts: found.map((one) => ({ expired: false, ...one })) });
const jobs = (status: string): string =>
  JSON.stringify({
    jobs: [
      { name: 'dump', status },
      { name: 'restore', status: 'completed' },
    ],
  });

// GitHub's answers: work/<n>.json is the n-th list of artifacts, the last one stays.
const GH = `case "$*" in
*/runs/77/jobs*) cat "$TRIAL/jobs.json" ;;
*/runs/77/artifacts*) echo x >> "$TRIAL/asked"; n=$(wc -l < "$TRIAL/asked")
  [ -e "$TRIAL/list-$n.json" ] || n=last; cat "$TRIAL/list-$n.json" ;;
*) exit 9 ;;
esac`;

const wait = (files: Record<string, string>, more: Record<string, string> = {}): RestoreRun =>
  runRestore('wait.sh', { files, env: { ...ENV, ...more }, programs: { gh: GH } });

test('the newest file of this run by its prefix is named', () => {
  const later = { ...NEW, name: 'restore-copy-77-2', created_at: '2026-12-20T02:10:00Z' };
  const files = { 'jobs.json': jobs('in_progress'), 'list-last.json': artifacts(later, NEW, MINE) };
  const run = wait(files);
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(run.outputs, ['name=restore-copy-77-2']);
  assert.ok(run.calls.every((call) => call.startsWith('gh api --method GET repos/owner/name/')));
});

test('it asks again until the file is there', () => {
  const run = wait({
    'jobs.json': jobs('in_progress'),
    'list-1.json': artifacts(),
    'list-2.json': artifacts(MINE),
    'list-last.json': artifacts(NEW),
  });
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(run.outputs, ['name=restore-copy-77']);
  assert.equal(run.calls.filter((call) => call.includes('/artifacts')).length, 3);
});

test('a file from an earlier attempt of the same run, or an expired one, does not count', () => {
  const list = artifacts(OLD, { ...NEW, expired: true });
  const run = wait({ 'jobs.json': jobs('in_progress'), 'list-last.json': list }, SHORT);
  assertRed(run, /no file restore-copy-\* after 2 seconds/);
  assert.deepEqual(run.outputs, []);
  const border = { ...NEW, created_at: SINCE };
  const same = wait({ 'jobs.json': jobs('in_progress'), 'list-last.json': artifacts(border) });
  assert.equal(same.status, 0, same.log);
});

test('the job that should make it has ended: no more waiting, after one last look', () => {
  const run = wait({ 'jobs.json': jobs('completed'), 'list-last.json': artifacts(MINE) });
  assertRed(run, /the job «dump» has ended without a file restore-copy-\*/);
  assert.deepEqual(
    run.calls.map((call) => /\/(jobs|artifacts)/.exec(call)?.[1]),
    ['jobs', 'artifacts'],
  );
  const late = wait({ 'jobs.json': jobs('completed'), 'list-last.json': artifacts(NEW) });
  assert.deepEqual([late.status, late.outputs], [0, ['name=restore-copy-77']]);
});

test('GitHub that fails or talks nonsense is asked again, and its words stay out', () => {
  for (const gh of [TELLTALE, 'echo "<html> db.example.com"']) {
    const run = runRestore('wait.sh', { env: { ...ENV, ...SHORT }, programs: { gh } });
    assertRed(run, /no file restore-copy-\* after 2 seconds/);
    assert.ok(run.calls.length > 2);
  }
});

test('a name that is no plain name is not handed on', () => {
  const list = artifacts({ ...NEW, name: 'restore-copy-77\non=true' });
  const run = wait({ 'jobs.json': jobs('in_progress'), 'list-last.json': list });
  assertRed(run, /name/);
  assert.deepEqual(run.outputs, []);
});

test('SINCE must be a time as GitHub writes it, or an old file could pass', () => {
  for (const time of ['', 'yesterday', '2026-12-20 02:00']) {
    const run = wait({ 'jobs.json': jobs('completed') }, { SINCE: time });
    assertRed(run, /SINCE/);
    assert.deepEqual(run.calls, []);
  }
});
