// Step «Read the last runs»: what is asked of GitHub, and that a half answer is never handed on.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asksFor, daysAgo, gather, GH, jobs, page, read } from '../testing/github.ts';
import { run, STEP, TWO, written } from '../testing/github.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';

// GitHub lists a run by the day it was made and lets it be started again for 30 days.
const askedFrom = ({ calls }: ScriptRun): number =>
  Date.parse(/-f created=>=(\S+)/.exec(calls.join('\n'))?.[1] ?? '');

test('the runs of this workflow on develop, and the jobs of every attempt of each', () => {
  const out = gather(TWO);
  assert.equal(out.status, 0, out.log);
  const [list = '', ...more] = asksFor(out, 'repos/o/r/actions/workflows/db-backup.yml/runs');
  assert.deepEqual(more, []);
  assert.match(list, /--method GET .*-f branch=develop .*-F per_page=100/);
  assert.ok(Math.abs(askedFrom(out) - Date.parse(daysAgo(40))) < 60_000, list);
  for (const id of [11, 12]) {
    const [call = ''] = asksFor(out, `repos/o/r/actions/runs/${id}/jobs`);
    assert.match(call, /-f filter=all -F per_page=100/);
  }
  assert.equal(out.calls.filter((call) => call.startsWith('gh ')).length, 3);
  assert.deepEqual(
    read(out)
      .jobs.map((job) => job.run_id)
      .sort(),
    [11, 12],
  );
});

test('only what the plan reads is written, no title and no name of a person', () => {
  const answer = jobs(12, { conclusion: 'cancelled' });
  const out = gather({ 'page-1.json': page(12), 'jobs-12.json': answer });
  const { id, event, status, created_at } = run(12);
  assert.deepEqual(written(out, 'runs'), [{ id, event, status, created_at }]);
  const started = '2026-12-20T08:09:10Z';
  const ended = { conclusion: 'cancelled', started_at: started };
  const job = { run_id: 12, name: 'dump', ...ended, steps: [STEP] };
  assert.deepEqual(written(out, 'jobs'), [job]);
});

test('every page is read, and another number of days is taken over', () => {
  const files = { ...TWO, 'page-2.json': page(10), 'jobs-10.json': jobs(10) };
  const out = gather(files, { SINCE_DAYS: '2' });
  assert.deepEqual(
    read(out).runs.map(({ id }) => id),
    [12, 11, 10],
  );
  assert.ok(Math.abs(askedFrom(out) - Date.parse(daysAgo(33))) < 60_000);
});

test('a run that was started again: every attempt is read, a job that GitHub repeats once', () => {
  const [first, second] = [daysAgo(1), daysAgo(0.5)];
  const job = (name: string, started_at: string) => ({
    run_id: 12,
    name,
    started_at,
    steps: [STEP],
  });
  const all = [job('plan', first), job('dump', first), job('plan', first), job('dump', second)];
  const out = gather({ ...TWO, 'jobs-12.json': JSON.stringify({ jobs: all }) });
  const kept = read(out).jobs.filter((one) => one.run_id === 12);
  assert.deepEqual(kept.map((one) => [one.name, one.started_at]).sort(), [
    ['dump', first],
    ['dump', second],
    ['plan', first],
  ]);
});

test('no run, a run without jobs and a job without steps are answers too', () => {
  assert.deepEqual(read(gather({ 'page-1.json': page() })), { runs: [], jobs: [] });
  const none = { ...TWO, 'jobs-12.json': '{"jobs":[]}', 'jobs-11.json': jobs(11, { steps: null }) };
  assert.deepEqual(
    read(gather(none)).jobs.map(({ run_id: id, steps }) => [id, steps]),
    [[11, []]],
  );
});

test('a job that has not ended, or of which GitHub says no end, is an answer too', () => {
  for (const over of [{ conclusion: null }, {}])
    assert.equal(read(gather({ ...TWO, 'jobs-12.json': jobs(12, over) })).jobs.length, 2);
});

test('an answer without its list is no answer', () => {
  for (const file of ['page-1.json', 'jobs-12.json'])
    assert.equal(gather({ ...TWO, [file]: '{"message":"busy"}' }).status, 1, file);
});

test('the runs are read together, eight at a time and not more', () => {
  const ids = Array.from({ length: 24 }, (_, i) => i + 1);
  const files = Object.fromEntries(ids.map((id) => [`jobs-${id}.json`, jobs(id)]));
  const busy = 'mkdir now-$$; ls -d now-* | wc -l >> busy; /bin/sleep 0.1; rmdir now-$$';
  const gh = `case "$*" in */jobs*) ${busy} ;; esac\n${GH}`;
  const out = gather({ ...files, 'page-1.json': page(...ids) }, {}, gh);
  assert.equal(read(out).jobs.length, 24, out.log);
  const most = Math.max(...(out.files.busy ?? '').split('\n').map(Number));
  assert.ok(most > 1 && most <= 8, `${most} at once`);
});

const CALLS = Object.entries({ runs: 'db-backup.yml/runs', 'jobs-11': 'runs/11/jobs' });

test('a call is tried three times; its half answers are thrown away', () => {
  for (const [failing, path] of CALLS) {
    const out = gather(TWO, { FAILING: failing, FAILS: '2' });
    assert.equal(out.status, 0, out.log);
    assert.equal(asksFor(out, path).length, 3);
    assert.equal(read(out).jobs.length, 2);
  }
});

test('a call that stays without an answer stops the step and leaves nothing to decide on', () => {
  for (const [failing, path] of CALLS) {
    const out = gather(TWO, { FAILING: failing, FAILS: '99' });
    assert.equal(out.status, 1, failing);
    assert.equal(asksFor(out, path).length, 3);
    assert.match(out.log, /::error::/);
    const left = Object.keys(out.files).filter((file) => file.startsWith('facts/'));
    assert.deepEqual(left, []);
    const pauses = out.calls.filter((call) => call.startsWith('sleep '));
    assert.deepEqual([...new Set(pauses)], ['sleep 1', 'sleep 2', 'sleep 0']);
  }
});
