// Heavy work (public.work_items) in a restored copy: a kind goes on only when its code says that
// it reaches nobody by itself (reaches: 'inside', apps/api x.work.ts) and both files name it. So a
// kind that somebody forgets to name is stopped, not sent.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const API = new URL('../../../../../../apps/api/src/', import.meta.url);
const sqlOf = (name: string): string =>
  readFileSync(new URL(`../sql/${name}.sql`, import.meta.url), 'utf8')
    .replaceAll(/--.*$/gm, '')
    .replaceAll(/\s+/g, ' ');

const specs = readdirSync(API, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.work.ts') && !path.includes('testing/'))
  .map((path) => readFileSync(new URL(path, API), 'utf8'));
const inside = specs
  .filter((code) => /^ {2}reaches: 'inside',$/m.test(code))
  .map((code) => /^ {2}kind: workKind\.enum\['([\w.]+)'\],$/m.exec(code)?.at(1))
  .toSorted();

/** The kinds that a file lets go on. */
const named = (name: string): string[] => {
  const [, list = ''] = /kind <> all \(array\[(.*?)\]\)/.exec(sqlOf(name)) ?? [];
  return [...list.matchAll(/'([\w.]+)'/g)].map(([, kind = '']) => kind).toSorted();
};

test('exactly the kinds that reach nobody go on, in both files', () => {
  assert.ok(inside.length > 0 && !inside.includes(undefined), 'the kinds are not found');
  for (const file of ['sending-off', 'sending-check']) assert.deepEqual(named(file), inside, file);
});

test('every other open item is stopped and stays readable, also one that was in hand', () => {
  const stops =
    "update public.work_items set state = 'stopped', code = 'restored', token = null, " +
    "ended_at = now() where state = 'open' and kind <> all (array[";
  assert.ok(sqlOf('sending-off').includes(stops));
});

test('the check counts an open item of another kind as something that goes out', () => {
  const check = sqlOf('sending-check');
  const counts = "count(*) as reaching from public.work_items where state = 'open' and kind <> all";
  assert.ok(check.includes(counts));
  assert.match(check, /select 'ready', .*\+ :loud \+ :reaching;/);
});

test('a copy from before the table stops neither file', () => {
  const asks = /to_regclass\('public\.work_items'\) is not null/;
  for (const file of ['sending-off', 'sending-check']) assert.match(sqlOf(file), asks);
});
