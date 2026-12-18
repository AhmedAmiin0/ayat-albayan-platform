import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parenGroup, splitTop, statements } from '../sql.mjs';

test('statements keep their first line, lower-case words and their own text', () => {
  const sql = '-- a\n/* b\n c */ ALTER TABLE "T"\n  ADD x text;\n\nselect \'a;b\';\n';
  assert.deepEqual(statements(sql), [
    { line: 3, words: 'alter table t add x text', text: 'ALTER TABLE "T" ADD x text' },
    { line: 6, words: 'select', text: "select 'a;b'" },
  ]);
});

test('a long statement is shown cut short', () => {
  const [{ text }] = statements(`drop table ${'t'.repeat(200)};`);
  assert.equal(text.length, 91);
  assert.ok(text.endsWith('…'));
});

test('splitTop splits a comma list outside parentheses only', () => {
  assert.deepEqual(splitTop('a numeric(12, 2), b int default f(1, 2) , c'), [
    'a numeric(12, 2)',
    'b int default f(1, 2)',
    'c',
  ]);
  assert.deepEqual(splitTop(''), ['']);
});

test('parenGroup reads the balanced group that opens at the index', () => {
  const text = 'f(a numeric(1, 2), b text) returns table (x int)';
  assert.equal(parenGroup(text, 1), 'a numeric(1, 2), b text');
});
