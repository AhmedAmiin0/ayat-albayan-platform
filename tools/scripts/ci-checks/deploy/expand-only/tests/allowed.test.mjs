import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findings } from '../check.mjs';

const fn = (head) => `${head} returns int language sql as $$ select 1 $$;`;

const ALLOWED = [
  'drop index if exists lessons_x;',
  'drop policy if exists p on public.lessons;',
  'drop trigger if exists t on public.lessons;',
  'alter table lessons drop constraint if exists lessons_check;',
  'alter table lessons alter column x drop default, alter column y drop not null;',
  "alter table lessons alter column type set default 'a';",
  'alter table lessons add column x int not null default 0;',
  'alter table lessons add column id uuid not null generated always as (gen_random_uuid()) stored;',
  'alter table lessons add column if not exists x numeric(12, 2) check (x is null or x > 0);',
  'alter table lessons add constraint c check (x is not null) not valid;',
  "alter type public.status add value if not exists 'x' after 'y';",
  'alter index lessons_x rename to lessons_y;',
  'alter policy p on lessons rename to q;',
  'alter trigger t on lessons rename to u;',
  "alter function public.f() set search_path = '';",
  'alter publication supabase_realtime drop table public.lessons;',
  'revoke insert, update, delete, truncate, references on public.t from anon;',
  'create trigger t before truncate on public.t for each statement execute function f();',
  'create table t (id uuid references public.lessons (id) on delete cascade);',
];

test('expanding statements and drops no running code reads pass', () => {
  for (const sql of ALLOWED) assert.deepEqual(findings(sql), [], sql);
});

const SAME_FILE = [
  `drop function if exists public.admin_list_users(text, public.user_role, text, int, int);
${fn(`create function public.admin_list_users(
  q text default null, role public.user_role default null, status text default null,
  lim int default 25, off int default 0
)`)}`,
  `drop function if exists public.channel_summaries(uuid, uuid[], text[]);\n${fn(
    'create function public.channel_summaries(p_profile uuid, p_student_ids uuid[], p_count_roles text[])',
  )}`,
  "drop function f(int);\ncreate function f(inout p int, out q text) language sql as $$ select 1, 'a' $$;",
  `${fn('create function g()')}\ndrop function if exists g();`,
  'drop view if exists v;\ncreate or replace view v as select 1;',
  'drop materialized view mv;\ncreate materialized view mv as select 1;',
  "drop type if exists public.t;\ncreate type public.t as enum ('a');",
  'create schema s;\ndrop schema s;',
  [
    'create table if not exists public.t (id int);',
    'alter table public.t drop column id, alter column x type text, alter column y set not null;',
    'alter table t add column z int not null;',
    'alter table t rename column z to w;',
    'truncate t;',
    'drop table t;',
  ].join('\n'),
];

test('a drop the same file makes up for, and any change to a table it created first, pass', () => {
  for (const sql of SAME_FILE) assert.deepEqual(findings(sql), [], sql);
});

test('statements inside comments, strings and dollar-quoted bodies are not read', () => {
  const sql = [
    '-- drop table lessons;',
    "-- it's fine: alter table lessons drop column x;",
    '/* alter table lessons drop column x;',
    '   truncate lessons; */',
    "insert into notes values ('drop table lessons; -- it''s', E'it\\'s; drop table x;');",
    'create function f() returns void language sql as $$ drop table lessons; $$;',
    'create function g() returns void language plpgsql as $fn$ begin truncate lessons; end $fn$;',
    "comment on column lessons.x is 'rename to y; drop view v';",
  ].join('\n');
  assert.deepEqual(findings(sql), []);
});
