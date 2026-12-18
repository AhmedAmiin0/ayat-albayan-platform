import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findings } from '../check.mjs';

const kinds = (sql) => findings(sql).map((f) => f.kind);
const fn = (head) => `${head} returns int language sql as $$ select 1 $$;`;

const REFUSED = [
  ['drop table if exists public.old_t;', 'drop table'],
  ['alter table public.lessons drop column x;', 'drop column'],
  ['alter table only lessons drop x;', 'drop column'],
  ['alter table lessons add y int, drop if exists x;', 'drop column'],
  ['ALTER TABLE "Lessons" DROP COLUMN "X";', 'drop column'],
  ['alter table lessons rename to classes;', 'rename'],
  ['alter table lessons rename column a to b;', 'rename'],
  ['alter table lessons rename a to b;', 'rename'],
  ['alter table lessons rename constraint lessons_a_key to lessons_b_key;', 'rename'],
  ['alter table lessons set schema archive;', 'rename'],
  ["alter type public.status rename value 'a' to 'b';", 'rename'],
  ['alter view public.v_threads rename to v_chats;', 'rename'],
  ['alter function public.f(uuid) rename to g;', 'rename'],
  ['alter table lessons alter column x type bigint;', 'retype'],
  ['alter table lessons alter column x set data type text using x::text;', 'retype'],
  ['alter table lessons alter type type text;', 'retype'],
  ['alter table lessons alter column type type text;', 'retype'],
  ['alter table lessons alter column x set not null;', 'set not null'],
  ['alter table lessons add column x int not null;', 'not null column'],
  ['alter table lessons add unique_code text not null references t (id);', 'not null column'],
  ['drop view if exists public.v_threads;', 'drop view'],
  ['drop materialized view mv;', 'drop view'],
  ['drop function if exists public.f(uuid, text);', 'drop function'],
  ['drop procedure p(int);', 'drop function'],
  ['drop function f;', 'drop function'],
  ['drop type public.expense_category;', 'drop type'],
  ['drop schema archive;', 'drop schema'],
  ['truncate table public.lessons;', 'truncate'],
  ['truncate lessons, reports restart identity;', 'truncate'],
  ['drop index if exists lessons_x cascade;', 'cascade'],
];

test('each destructive statement is refused with its kind', () => {
  for (const [sql, kind] of REFUSED) assert.deepEqual(kinds(sql), [kind], sql);
});

test('a drop with cascade is refused for the drop and for what it takes along', () => {
  assert.deepEqual(kinds('drop table t cascade;'), ['drop table', 'cascade']);
});

test('each destructive action of one alter table is its own finding', () => {
  const sql = 'alter table t drop column a, alter column b type text, alter column c set not null;';
  assert.deepEqual(kinds(sql), ['drop column', 'retype', 'set not null']);
});

test('a finding gives the line its statement starts on and its text on one line', () => {
  const sql = "-- header\nset local lock_timeout = '5s';\n\nalter table public.lessons\n  drop column x;\n";
  assert.deepEqual(findings(sql), [
    { line: 4, kind: 'drop column', text: 'alter table public.lessons drop column x' },
  ]);
});

test('a quote or $$ inside a comment does not hide the statement after it', () => {
  assert.deepEqual(kinds("-- don't use $$ here\ndrop table lessons;\n"), ['drop table']);
});

test('a table dropped before the file creates it again is refused: its rows are lost', () => {
  assert.deepEqual(kinds('drop table if exists t;\ncreate table t (id int);\n'), ['drop table']);
});

test('a function drop with other argument types than the file creates is refused', () => {
  const cases = [
    `drop function f(uuid, numeric);\n${fn('create function f(p uuid, n numeric, r uuid default null)')}`,
    `drop function f(int);\n${fn('create function f(p integer)')}`,
    `drop function f(int);\n${fn('create function f(p bigint)')}`,
    `drop function f(a uuid);\n${fn('create function f(b uuid)')}`,
    `drop function f(uuid);\n${fn('create function g(p uuid)')}`,
  ];
  for (const sql of cases) assert.deepEqual(kinds(sql), ['drop function'], sql);
});
