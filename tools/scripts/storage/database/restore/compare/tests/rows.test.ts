import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RowsDigest, TableDigest } from '../../dump-text/index.ts';
import { compareRows, newInAuth } from '../rows.ts';

const table = (rows: number, print = 'a', columns = 'id'): TableDigest => ({
  rows,
  print,
  columns,
});

/** `kind name: fault` of every difference. */
const told = (copy: RowsDigest, target: RowsDigest): string[] =>
  compareRows({ copy, target }).map(
    ({ kind, subject, fault }) => `${kind} ${subject.shown}: ${fault}`,
  );

const WHOLE = {
  'public.lessons': table(300),
  'auth.users': table(40),
  'sequence public.students_code_seq': table(0, '5000 true'),
};

test('the same tables with the same rows, in any order: nothing to tell', () => {
  assert.deepEqual(told(WHOLE, Object.fromEntries(Object.entries(WHOLE).reverse())), []);
});

test('fewer rows, more rows, and other rows are three different faults', () => {
  const lessons = (rows: number, print?: string): string[] =>
    told(WHOLE, { ...WHOLE, 'public.lessons': table(rows, print) });
  assert.deepEqual(lessons(297, 'b'), ['rows table public.lessons: rows missing: 3']);
  assert.deepEqual(lessons(301, 'b'), ['rows table public.lessons: rows too many: 1']);
  assert.deepEqual(lessons(299), ['rows table public.lessons: rows missing: 1']);
  assert.deepEqual(lessons(300, 'b'), [
    'rows table public.lessons: as many rows, but not the same ones',
  ]);
});

test('rows under other columns are told as that: a newer sign-in server is no lost row', () => {
  const users = { ...WHOLE, 'auth.users': table(40, 'b', 'id, added') };
  assert.deepEqual(told(WHOLE, users), ['rows table auth.users: other columns']);
  const empty = (columns: string): RowsDigest => ({
    'auth.saml_providers': table(0, '0', columns),
  });
  assert.deepEqual(told(empty('id'), empty('id, added')), []);
});

test('a difference that would tell how large the table is gets no number', () => {
  const lessons = (copy: number, target: number): string | undefined =>
    told({ 'public.lessons': table(copy) }, { 'public.lessons': table(target, 'b') })[0];
  const cases: [number, number, string][] = [
    [300, 0, 'rows missing: all'],
    [300, 269, 'rows missing: many'],
    [300, 270, 'rows missing: 30'],
    [300, 330, 'rows too many: 30'],
    [300, 331, 'rows too many: many'],
    [0, 300, 'rows too many: all'],
    // Loaded twice, whole or nearly: the difference is the size of the table.
    [57, 114, 'rows too many: many'],
    [57, 113, 'rows too many: many'],
    [114, 57, 'rows missing: many'],
    // One row is what a damage takes away; it tells nothing of the others.
    [1, 2, 'rows too many: 1'],
    [2, 1, 'rows missing: 1'],
  ];
  for (const [copy, target, fault] of cases)
    assert.equal(lessons(copy, target), `rows table public.lessons: ${fault}`);
});

test('a table that stands on one side only, with rows or without', () => {
  const { 'auth.users': users, ...rest } = WHOLE;
  assert.deepEqual(told(WHOLE, rest), ['rows table auth.users: missing']);
  assert.deepEqual(told(rest, WHOLE), ['rows table auth.users: only in the restored database']);
  assert.deepEqual(told({ ...rest, 'auth.users': table(0) }, rest), [
    'rows table auth.users: missing',
  ]);
  assert.equal(users.rows, 40);
});

test('an empty table that only a newer sign-in server has is counted, not a difference', () => {
  const newer = {
    ...WHOLE,
    'auth.passkeys': table(0),
    'sequence auth.passkeys_id_seq': table(0, '1 false', ''),
  };
  assert.deepEqual(told(WHOLE, newer), []);
  assert.deepEqual(newInAuth({ copy: WHOLE, target: newer }), [
    { type: 'empty table', fault: 'extra' },
    { type: 'counter', fault: 'extra' },
  ]);
  assert.deepEqual(newInAuth({ copy: newer, target: newer }), []);
  assert.equal(told(newer, WHOLE).length, 2, 'the other way round it is lost');
  // With rows somebody signed in there already, and in public every table is ours.
  for (const [name, one] of Object.entries({
    'auth.passkeys': table(1),
    'public.passkeys': table(0),
    'authors.passkeys': table(0),
  })) {
    const target = { ...WHOLE, [name]: one };
    assert.deepEqual(told(WHOLE, target), [`rows table ${name}: only in the restored database`]);
    assert.deepEqual(newInAuth({ copy: WHOLE, target }), []);
  }
});

test('a counter is a kind of its own, and its number is not told', () => {
  const name = 'sequence public.students_code_seq';
  const back = told(WHOLE, { ...WHOLE, [name]: table(0, '1200 true') });
  assert.deepEqual(back, ['counters counter public.students_code_seq: another number']);
  const { [name]: gone, ...rest } = WHOLE;
  assert.deepEqual(told(WHOLE, rest), ['counters counter public.students_code_seq: missing']);
  assert.equal(gone.print, '5000 true');
});

test('the lists of migrations are left out: start.sh has compared them', () => {
  const lists = {
    'auth.schema_migrations': table(85),
    'supabase_migrations.schema_migrations': table(362),
  };
  assert.deepEqual(told({ ...WHOLE, ...lists }, WHOLE), []);
  assert.equal(told({ ...WHOLE, 'public.schema_migrations': table(1) }, WHOLE).length, 1);
});
