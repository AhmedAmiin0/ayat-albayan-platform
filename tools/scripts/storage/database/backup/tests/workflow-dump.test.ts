// A start of db-backup.yml that makes a new dump: which steps run when one of them fails, and what
// the last job hears. A store that is down must never cost the others their file.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { NightResult } from '../testing/workflow/index.ts';
import { aDumpNight } from '../testing/workflow/index.ts';

const VAULT = "Lock the vault's entries";
const STORES = ['Keep the encrypted copy', 'Copy to MinIO', 'Copy to the second company'];
const [GITHUB = '', MINIO = '', SECOND = ''] = STORES;
const WATCHER = 'Tell the watcher';

const having = (night: NightResult, outcome: string): string[] =>
  Object.entries(night.outcomes).flatMap(([name, value]) => (value === outcome ? [name] : []));
const ran = (night: NightResult, names: string[]): boolean[] =>
  names.map((name) => night.outcomes[name] === 'success');

test('a good night: measured, dumped once, kept at three places, the watcher told', () => {
  const night = aDumpNight();
  assert.deepEqual(having(night, 'skipped'), [
    'Get the lock of the restore test',
    'Fetch the file of the last dump',
    'Check the fetched file',
    'List the names of the saved keys',
    'Hand the names to the restore test',
  ]);
  assert.deepEqual([night.red, having(night, 'failure')], [false, []]);
  assert.deepEqual(
    [night.outputs.on, night.outputs.mb, night.outputs.kept],
    ['true', '204', 'true'],
  );
});

test('the order: size, dump, GitHub, vault, private stores, watcher', () => {
  const order = [
    'Check the switch',
    'Install pg_dump and age',
    'Log the database size',
    'Dump and encrypt',
    GITHUB,
    VAULT,
    MINIO,
    SECOND,
    WATCHER,
  ];
  const names = Object.keys(aDumpNight().outcomes).filter((name) => order.includes(name));
  assert.deepEqual(names, order);
});

test('one store down: the others get the file, the run is red, the copy counts as kept', () => {
  for (const down of STORES) {
    const night = aDumpNight({ breaks: [down] });
    const others = [...STORES.filter((name) => name !== down), VAULT, WATCHER];
    assert.deepEqual(ran(night, others), [true, true, true, true], down);
    assert.deepEqual([night.red, night.outputs.kept], [true, 'true'], down);
  }
});

test('the vault cannot be locked: red, but every store gets the dump', () => {
  const night = aDumpNight({ breaks: [VAULT] });
  assert.deepEqual(ran(night, [...STORES, WATCHER]), [true, true, true, true]);
  assert.equal(night.red, true);
});

test('all three stores down: nobody tells the watcher that there is a copy', () => {
  const night = aDumpNight({ breaks: STORES });
  assert.equal(night.outcomes[WATCHER], 'skipped');
  assert.deepEqual([night.red, night.outputs.kept], [true, 'false']);
});

test('no dump: nothing is locked, kept or told', () => {
  for (const broken of ['Install pg_dump and age', 'Dump and encrypt']) {
    const night = aDumpNight({ breaks: [broken] });
    const after = [...STORES, VAULT, WATCHER].map((name) => night.outcomes[name]);
    assert.deepEqual([...new Set(after)], ['skipped'], broken);
    assert.deepEqual([night.red, night.outputs.kept], [true, 'false'], broken);
  }
});

test('the size or the watcher does not answer: the copy is made and the run stays green', () => {
  const night = aDumpNight({ breaks: ['Log the database size', WATCHER] });
  assert.deepEqual(ran(night, ['Dump and encrypt', ...STORES]), [true, true, true, true]);
  assert.equal(night.red, false);
});

test('a store that is not set up is skipped, never green; without both, no vault file', () => {
  const one = aDumpNight({ tells: { 'switch.second': 'false' } });
  assert.deepEqual([one.outcomes[SECOND], one.outcomes[VAULT]], ['skipped', 'success']);
  const none = aDumpNight({ tells: { 'switch.minio': 'false', 'switch.second': 'false' } });
  assert.deepEqual(
    [MINIO, SECOND, VAULT].map((name) => none.outcomes[name]),
    Array(3).fill('skipped'),
  );
  assert.deepEqual(ran(none, [GITHUB, WATCHER]), [true, true]);
  assert.equal(none.red, false);
});

test('switched off: green, and nothing after the switch runs', () => {
  const night = aDumpNight({ tells: { 'switch.on': 'false' } });
  assert.deepEqual(having(night, 'success').length, 2, 'checkout and switch');
  assert.deepEqual([night.red, night.outputs.on, night.outputs.kept], [false, 'false', 'false']);
});

test('required but not set: the switch is red and nothing after it runs', () => {
  const night = aDumpNight({ breaks: ['Check the switch'], tells: { 'switch.on': '' } });
  assert.deepEqual([night.red, having(night, 'success').length], [true, 1]);
});
