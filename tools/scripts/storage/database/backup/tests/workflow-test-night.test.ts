// A night whose copy the job `restore` tries: what the job «dump» does for it. The copy matters
// more than its test, so none of these steps may stop, redden or delay a store.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { NightResult } from '../testing/workflow/index.ts';
import { aRefill, aTestNight, condition, jobOf, nameOf } from '../testing/workflow/index.ts';
import { render, stepOf } from '../testing/workflow/index.ts';

const LOCK = 'Get the lock of the restore test';
const NAMES = 'List the names of the saved keys';
const HAND = 'Hand the names to the restore test';
const VAULT = "Lock the vault's entries";
const STORES = ['Keep the encrypted copy', 'Copy to MinIO', 'Copy to the second company'];
const COPY = ['Dump and encrypt', VAULT, ...STORES, 'Tell the watcher'];
const NO_LOCK = { 'lock.recipient': '' };

const seen = (night: NightResult, names: string[]): string[] =>
  names.map((name) => night.outcomes[name] ?? 'missing');

test('the lock comes before the dump, the names after every store and the watcher', () => {
  const names = jobOf('dump').steps.map(nameOf);
  const place = (name: string): number => names.indexOf(name);
  assert.ok(place('Install pg_dump and age') < place(LOCK));
  assert.equal(place('Dump and encrypt'), place(LOCK) + 1);
  assert.deepEqual(names.slice(-3), ['Tell the watcher', NAMES, HAND]);
  const night = aTestNight();
  assert.deepEqual(seen(night, [LOCK, ...COPY, NAMES, HAND]), Array(9).fill('success'));
  assert.equal(night.red, false);
});

test('no lock, or a step that breaks on the way: the night is whole, green and has no names', () => {
  for (const breaks of [[], [LOCK]]) {
    const night = aTestNight({ breaks, tells: NO_LOCK });
    assert.deepEqual(seen(night, COPY), Array(6).fill('success'));
    assert.deepEqual(seen(night, [NAMES, HAND]), ['skipped', 'skipped']);
    assert.deepEqual([night.red, night.outputs.kept], [false, 'true']);
  }
});

test('the names cannot be read or handed on: green, only the test misses them', () => {
  const unread = aTestNight({ breaks: [NAMES] });
  assert.deepEqual([unread.outcomes[HAND], unread.red], ['skipped', false]);
  assert.equal(aTestNight({ breaks: [HAND] }).red, false);
});

test('a store or the vault is down: the names are handed on all the same', () => {
  const night = aTestNight({ breaks: [VAULT, ...STORES.slice(1)] });
  assert.deepEqual(seen(night, [NAMES, HAND]), ['success', 'success']);
  assert.equal(night.red, true);
});

test('no copy, no names: without the dump there is nothing to test', () => {
  const night = aTestNight({ breaks: ['Dump and encrypt'] });
  assert.deepEqual(seen(night, [NAMES, HAND]), ['skipped', 'skipped']);
});

test('no lock is asked for when the copy is switched off or only an old file is sent', () => {
  const off = aTestNight({ tells: { 'switch.on': 'false' } });
  assert.deepEqual(seen(off, [LOCK, NAMES, HAND]), Array(3).fill('skipped'));
  assert.equal(off.red, false);
  const refill = aRefill('minio', { tells: NO_LOCK });
  assert.deepEqual(seen(refill, [LOCK, NAMES, HAND]), Array(3).fill('skipped'));
  const paths = {
    'steps.switch.outputs.on': 'true',
    'needs.plan.outputs.action': 'refill',
    'needs.plan.outputs.test': 'true',
  };
  const scope = { paths, failed: false, cancelled: false };
  assert.equal(condition(stepOf('dump', LOCK).if, scope), false, 'whatever the plan says');
});

test('a run that is stopped reads no names from the database any more', () => {
  const paths = { 'steps.make.outcome': 'success', 'steps.lock.outputs.recipient': 'age1test' };
  const at = (cancelled: boolean): boolean =>
    condition(stepOf('dump', NAMES).if, { paths, failed: true, cancelled });
  assert.deepEqual([at(false), at(true)], [true, false]);
});

test('the lock of the test opens the copy and the names, never the keys of the vault', () => {
  const holding = jobOf('dump').steps.filter((step) =>
    JSON.stringify([step.env, step.run, step.with]).includes('steps.lock.'),
  );
  assert.deepEqual(holding.map(nameOf), ['Dump and encrypt', NAMES]);
  assert.deepEqual(Object.keys(stepOf('dump', VAULT).env), ['DB_URL', 'AGE_RECIPIENT', 'NAME']);
});

test('each has its own time, which the wait for the lock never reaches', () => {
  const minutes = [LOCK, NAMES, HAND].map((name) => stepOf('dump', name)['timeout-minutes']);
  // 180 seconds to wait, 20 for a call that hangs, 60 to fetch the file.
  assert.deepEqual(minutes, [5, 2, 2]);
});

test('three files of a run are public: the copy for 90 days, the two of the test for one', () => {
  const scope = {
    paths: { 'github.run_id': '7', 'github.run_attempt': '2', 'env.WORK': '/work' },
    failed: false,
    cancelled: false,
  };
  const uploads = ['dump', 'restore']
    .flatMap((id) => jobOf(id).steps)
    .filter(({ uses }) => uses.startsWith('actions/upload-artifact@'))
    .map(({ with: given }) =>
      Object.entries(given).map(([key, text]) => [key, render(text, scope)]),
    );
  const file = { 'if-no-files-found': 'error' };
  assert.deepEqual(uploads.map(Object.fromEntries), [
    {
      ...{ name: 'db-backup-7', path: 'backup/', 'retention-days': '90', ...file },
      'compression-level': '0',
    },
    { name: 'restore-names-7-2', path: 'names/', 'retention-days': '1', ...file },
    { name: 'restore-key-7-2', path: '/work/public/', 'retention-days': '1', ...file },
  ]);
});
