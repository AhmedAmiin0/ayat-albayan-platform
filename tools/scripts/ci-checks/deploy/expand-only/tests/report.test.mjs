import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verdict } from '../check.mjs';
import { reportLines } from '../report.mjs';

const FILE = 'packages/db/supabase/migrations/20270101000100_x.sql';
const report = (sql) => reportLines(FILE, verdict(sql));

test('a failing file gets one error per statement with its line, its text and the fix', () => {
  const [line, ...rest] = report('select 1;\ndrop table public.old_t;\n');
  assert.deepEqual(rest, []);
  assert.ok(line.startsWith(`::error file=${FILE},line=2::guard:expand-only: drop table at `));
  assert.match(line, /_x\.sql:2: drop table public\.old_t \| breaks: .+ \| fix: .+/);
  assert.match(line, /-- contract: <why>, code stopped using it in #<PR>/);
});

test('every kind the guard refuses has its own explanation', () => {
  const sql = [
    'drop table a;',
    'alter table b drop column x;',
    'alter table b rename to c;',
    'alter table b alter column x type text;',
    'alter table b alter column y set not null;',
    'alter table b add column z int not null;',
    'drop view v;',
    'drop function f(int);',
    'drop type t;',
    'drop schema s;',
    'truncate b;',
    'drop index i cascade;',
  ].join('\n');
  const lines = report(sql);
  assert.equal(lines.length, 12);
  assert.equal(new Set(lines.map((l) => l.split('| breaks: ')[1])).size, 12);
  assert.ok(lines.every((l) => !l.includes('undefined')));
});

test('a waived file gets a notice naming it and the statements it waives', () => {
  const sql = '-- contract: gone, code stopped using it in #9\ndrop table t;\n';
  assert.deepEqual(report(sql), [
    `::notice file=${FILE}::guard:expand-only: contract step in ${FILE}: gone, code stopped using it in #9`,
    `  waived ${FILE}:2 drop table: drop table t`,
  ]);
});

test('a header without a PR number is reported before the findings it does not waive', () => {
  const lines = report('-- contract: gone\ndrop table t;\n');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^::error file=.+::guard:expand-only: the contract header .+ #<PR>/);
  assert.match(lines[1], /^::error file=.+,line=2::/);
});

test('a clean file prints nothing', () => {
  assert.deepEqual(report('create table t (id int);\n'), []);
});
