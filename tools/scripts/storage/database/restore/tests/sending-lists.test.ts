// sending-off.sql: the switches it turns exist in the code, and its lock is the one that is lifted.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { listIn } from '../testing/source-list.ts';

const SETTINGS = new URL('../../../../../../packages/settings/src/', import.meta.url);
const INTEGRATIONS = new URL(
  '../../../../../../packages/catalog/src/integrations/',
  import.meta.url,
);
const sqlOf = (name: string): string =>
  readFileSync(new URL(`../sql/${name}.sql`, import.meta.url), 'utf8');

const switches = (kind: string): string[] =>
  [...sqlOf('sending-off').matchAll(new RegExp(`\\('${kind}', '(\\w+)', '`, 'g'))].map(
    ([, key = '']) => key,
  );

const defined = readdirSync(SETTINGS, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.ts') && !path.endsWith('.test.ts'))
  .flatMap((path) => [
    ...readFileSync(new URL(path, SETTINGS), 'utf8').matchAll(/^ {2}(\w+): \{$/gm),
  ])
  .map(([, key = '']) => key);

test('each setting it turns off is a setting of the code', () => {
  const settings = switches('setting');
  assert.equal(settings.length, 8);
  for (const key of settings) assert.ok(defined.includes(key), key);
});

test('each integration value it writes is a plain key of the code', () => {
  const plain = [
    ...listIn(new URL('keys/keys.ts', INTEGRATIONS), 'INTEGRATION_PLAIN_KEYS'),
    ...listIn(new URL('storage.ts', INTEGRATIONS), 'STORAGE_PLAIN_KEYS'),
  ];
  const integrations = switches('integration');
  assert.equal(integrations.length, 5);
  for (const key of integrations) assert.ok(plain.includes(key), key);
});

test('the worker is let go only by its own file, and by the holder that locked it', () => {
  const holder = /'([0-9a-f]{8}-0000-0000-0000-[0-9a-f]{12})'/;
  const [, locks] = holder.exec(sqlOf('sending-off')) ?? [];
  assert.ok(locks !== undefined);
  assert.equal(holder.exec(sqlOf('sending-on-worker'))?.[1], locks);
  assert.doesNotMatch(sqlOf('sending-on-switches'), /worker_lease/);
});

test('the files say the order of the way back: the worker first, the switches last', () => {
  const places = ['sending-on-worker', 'sending-on-switches'].map((name) =>
    /^-- Sending on, step (\d) of 2/.exec(sqlOf(name))?.at(1),
  );
  assert.deepEqual(places, ['1', '2']);
});

test('nothing is deleted but a setting that was not there before, and the lock', () => {
  const files = readdirSync(new URL('../sql/', import.meta.url))
    .filter((name) => name.startsWith('sending-'))
    .map((name) => name.replace('.sql', ''))
    .sort();
  assert.equal(files.length, 6);
  const deletes = files.flatMap((name) => [...sqlOf(name).matchAll(/delete from ([\w.]+)/g)]);
  assert.deepEqual(
    deletes.map(([, table]) => table),
    [
      'public.settings',
      'public.integration_config',
      'restore_ops.sending_before',
      'public.worker_lease',
    ],
  );
  for (const name of files) assert.doesNotMatch(sqlOf(name), /\b(truncate|drop table)\b/);
});
