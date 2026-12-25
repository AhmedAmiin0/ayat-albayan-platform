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

const files = readdirSync(API, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.work.ts') && !path.includes('testing/'))
  .map((path) => readFileSync(new URL(path, API), 'utf8'));
/** One text for each kind, so a file with two kinds never lends one the other's word. */
const specs = files.flatMap((code) => code.split('defineWork(').slice(1));
const inside = specs
  .filter((code) => /^ {2}reaches: 'inside',$/m.test(code))
  .map((code) => /^ {2}kind: workKind\.enum\['([\w.]+)'\],$/m.exec(code)?.at(1))
  .toSorted();

/** The kinds that a file lets go on. */
const named = (name: string): string[] => {
  const [, list = ''] = /kind <> all \(array\[(.*?)\]\)/.exec(sqlOf(name)) ?? [];
  return [...list.matchAll(/'([\w.]+)'/g)].map(([, kind = '']) => kind).toSorted();
};

/** The file with its list of kinds taken out. */
const anyList = (name: string): string =>
  sqlOf(name).replace(/(kind <> all \(array\[)[^\]]*/, '$1LIST');

test('exactly the kinds that reach nobody go on, in both files', () => {
  assert.ok(inside.length > 0 && !inside.includes(undefined), 'the kinds are not found');
  for (const file of ['sending-off', 'sending-check']) assert.deepEqual(named(file), inside, file);
});

test('every other open item is stopped and stays readable, also one that was in hand', () => {
  const stops =
    "is not null then update public.work_items set state = 'stopped', code = 'restored', " +
    "token = null, ended_at = now() where state = 'open' and kind <> all (array[LIST]); end if;";
  assert.ok(anyList('sending-off').includes(stops));
});

test('the check counts an open item of another kind as something that goes out', () => {
  const check = anyList('sending-check');
  const counts =
    '\\if :works select count(*) as reaching from public.work_items ' +
    "where state = 'open' and kind <> all (array[LIST]) \\gset \\endif";
  assert.ok(check.includes(counts));
  assert.match(check, /select 'ready', .*\+ :loud \+ :reaching;/);
});

test('a copy from before the table stops neither file', () => {
  const there = "to_regclass('public.work_items') is not null";
  assert.ok(sqlOf('sending-off').includes(`if ${there} then update public.work_items`));
  const guard = `\\set reaching 0 select ${there} as works \\gset \\if :works select count(*)`;
  assert.ok(sqlOf('sending-check').includes(guard));
});
