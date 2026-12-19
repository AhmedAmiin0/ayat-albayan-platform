import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verdict } from '../check.mjs';

const DROP = 'alter table public.lessons drop column old_x;\n';
const HEADER = '-- contract: old_x replaced by x, code stopped using it in #1234\n';

test('a contract header that names a PR waives the file', () => {
  const v = verdict(`-- Retire lessons.old_x.\n${HEADER}${DROP}`);
  assert.equal(v.state, 'waived');
  assert.equal(v.reason, 'old_x replaced by x, code stopped using it in #1234');
  assert.equal(v.found.length, 1);
  assert.equal(verdict(`-- CONTRACT: gone, code stopped using it in #9\r\n${DROP}`).state, 'waived');
});

test('a contract header without a reason or a PR number still fails', () => {
  assert.equal(verdict(`-- contract: old_x is unused\n${DROP}`).state, 'no-pr');
  assert.equal(verdict(`-- contract: #1234\n${DROP}`).state, 'no-pr');
  assert.equal(verdict(`-- contract:\n${DROP}`).state, 'no-pr');
});

test('only the leading comment block holds the header', () => {
  assert.equal(verdict(`${DROP}${HEADER}`).state, 'failed');
  const inBody = `create function f() returns int language sql as $$\n${HEADER}select 1 $$;\n${DROP}`;
  assert.equal(verdict(inBody).state, 'failed');
  assert.equal(verdict(`/*\n${HEADER}*/\n${DROP}`).state, 'failed');
});

test('a destructive file without a header fails', () => {
  assert.equal(verdict(DROP).state, 'failed');
});

test('a file with nothing destructive is clean, with a header or without', () => {
  assert.equal(verdict('create table t (id int);\n').state, 'clean');
  assert.equal(verdict(`${HEADER}select 1;\n`).state, 'clean');
  assert.equal(verdict('-- contract: no pr\nselect 1;\n').state, 'clean');
});
