// A start of db-backup.yml that brings the last file to a store that missed it, and when the jobs
// start at all. A dump costs traffic of the database: only the plan may ask for one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { NightResult } from '../testing/workflow/index.ts';
import { aRefill, condition, jobOf, render, starts, stepOf } from '../testing/workflow/index.ts';

const FETCH = ['Fetch the file of the last dump', 'Check the fetched file'];
const VAULT = "Lock the vault's entries";
const [MINIO, SECOND] = ['Copy to MinIO', 'Copy to the second company'];
const PRIVATE = [VAULT, MINIO, SECOND];

/** Does the last job start, and so may turn the run red? */
const last = (told: { action: string; on: string; late: string }, over = {}): boolean => {
  const needs = { 'plan.action': told.action, 'plan.late': told.late, 'dump.on': told.on };
  return starts(jobOf('verdict'), { needs }, over);
};
const seen = (night: NightResult, names: string[]): string[] =>
  names.map((name) => night.outcomes[name] ?? 'missing');

test('a refill only fetches: no size, no dump, no second public file, no watcher', () => {
  const night = aRefill('minio second');
  const dumpOnly = [
    'Log the database size',
    'Dump and encrypt',
    'Keep the encrypted copy',
    'Tell the watcher',
  ];
  assert.deepEqual(seen(night, dumpOnly), Array(4).fill('skipped'));
  assert.deepEqual(seen(night, [...FETCH, ...PRIVATE]), Array(5).fill('success'));
  assert.deepEqual([night.red, night.outputs.kept], [false, 'false']);
});

test('only the store that is behind gets the file', () => {
  assert.deepEqual(seen(aRefill('minio'), PRIVATE), ['success', 'success', 'skipped']);
  assert.deepEqual(seen(aRefill('second'), PRIVATE), ['success', 'skipped', 'success']);
});

test('a store that is still down does not cost the other one its file', () => {
  const night = aRefill('minio second', { breaks: [VAULT, MINIO] });
  assert.deepEqual(seen(night, PRIVATE), ['failure', 'failure', 'success']);
  assert.equal(night.red, true);
});

test('a store that is behind but no longer set up: no vault file is made for nobody', () => {
  const night = aRefill('second', { tells: { 'switch.second': 'false' } });
  assert.deepEqual(seen(night, PRIVATE), ['skipped', 'skipped', 'skipped']);
});

test('switched off since the last dump: nothing is fetched and nothing is written', () => {
  const tells = { 'switch.on': 'false', 'switch.minio': 'true' };
  const night = aRefill('minio', { tells });
  assert.deepEqual(seen(night, [...FETCH, ...PRIVATE]), Array(5).fill('skipped'));
  assert.equal(night.red, false);
});

test('the file cannot be fetched or is not whole: red, nothing is sent, no new dump', () => {
  for (const breaks of [FETCH, FETCH.slice(1)]) {
    const night = aRefill('minio second', { breaks });
    assert.deepEqual(seen(night, [...PRIVATE, 'Dump and encrypt']), Array(4).fill('skipped'));
    assert.equal(night.red, true, breaks[0]);
  }
});

test('the download fails: the check still runs, because only its sentence says what to do', () => {
  const night = aRefill('minio', { breaks: FETCH });
  assert.deepEqual(seen(night, FETCH), ['failure', 'failure']);
});

test('no pg_dump and no age: the locked file is sent all the same, only the vault misses', () => {
  const night = aRefill('minio second', { breaks: ['Install pg_dump and age', VAULT] });
  assert.deepEqual(seen(night, [...FETCH, ...PRIVATE]), [
    'success',
    'success',
    'failure',
    'success',
    'success',
  ]);
  assert.equal(night.red, true);
});

test('the switch refuses, or the run was cancelled: nothing is fetched', () => {
  const refused = aRefill('minio', { breaks: ['Check the switch'], tells: { 'switch.on': '' } });
  assert.deepEqual(seen(refused, [...FETCH, ...PRIVATE]), Array(5).fill('skipped'));
  const paths = { 'steps.switch.outputs.on': 'true', 'needs.plan.outputs.action': 'refill' };
  for (const name of FETCH) {
    const at = (cancelled: boolean): boolean =>
      condition(stepOf('dump', name).if, { paths, failed: true, cancelled });
    assert.deepEqual([at(false), at(true)], [true, false], name);
  }
});

test('the file comes from the run that the plan names', () => {
  const { uses, with: from } = stepOf('dump', FETCH[0] ?? '');
  assert.match(uses, /^actions\/download-artifact@v4$/);
  const paths = { 'needs.plan.outputs.run': '7', 'github.token': 'token' };
  const scope = { paths, failed: false, cancelled: false };
  const told = Object.entries(from).map(([name, text]) => [name, render(text, scope)]);
  assert.deepEqual(Object.fromEntries(told), {
    name: 'db-backup-7',
    'run-id': '7',
    'github-token': 'token',
    path: 'backup/',
  });
});

test('the job «dump» starts for a dump or a refill, never without a plan', () => {
  const at = (action: string, failed = false): boolean =>
    starts(jobOf('dump'), { needs: { 'plan.action': action } }, { failed });
  assert.deepEqual(
    ['dump', 'refill', 'none', ''].map((action) => at(action)),
    [true, true, false, false],
  );
  assert.equal(at('dump', true), false, 'the plan failed after it wrote its answer');
});

test('the last job speaks after a dump, also a failed one; not when off or cancelled', () => {
  const at = (action: string, on: string, over = {}): boolean =>
    last({ action, on, late: 'false' }, over);
  assert.equal(at('dump', 'true'), true);
  assert.equal(at('dump', 'true', { failed: true }), true);
  assert.equal(at('dump', 'true', { cancelled: true }), false);
  assert.deepEqual(
    [at('dump', 'false'), at('dump', ''), at('refill', 'true'), at('none', ''), at('', '')],
    Array(5).fill(false),
  );
});

test('no copy for 30 hours and no dump now: the last job speaks, so no such run is green', () => {
  assert.equal(last({ action: 'none', on: '', late: 'true' }), true, 'the job «dump» was skipped');
  assert.equal(last({ action: 'refill', on: 'true', late: 'true' }), true);
  assert.equal(
    last({ action: 'refill', on: 'true', late: 'true' }, { failed: true }),
    true,
    'a store is still down',
  );
  assert.equal(last({ action: 'none', on: '', late: 'true' }, { cancelled: true }), false);
  assert.equal(last({ action: 'dump', on: 'false', late: 'true' }), false, 'switched off');
  assert.equal(last({ action: '', on: '', late: '' }), false, 'the plan failed and is red itself');
});
