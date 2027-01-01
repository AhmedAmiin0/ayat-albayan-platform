import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { aDataText } from '../../testing/data-text.builder.ts';
import type { Row } from '../../testing/data-text.types.ts';
import { linesOf, readRows, type RowsDigest } from '../index.ts';

async function* once(text: string): AsyncGenerator<string> {
  yield await Promise.resolve(text);
}

/** The way the command reads: bytes, each one a character. */
const digest = (text: string): Promise<RowsDigest> =>
  readRows(linesOf(once(Buffer.from(text).toString('latin1'))));

const LESSONS = 'public.lessons';
const lessons = (...rows: Row[]): Promise<RowsDigest> =>
  digest(aDataText().table(LESSONS, 'id, note', rows).build());

const A: Row = ['1', 'first'];
const B: Row = ['2', 'second'];
const C: Row = ['3', null];

test('every table and every counter of a text, and nothing else', async () => {
  const text = aDataText()
    .table(LESSONS, 'id, note', [A, B])
    .table('auth.users', 'id', [])
    .counter('public.students_code_seq', 5000)
    .build();
  const read = await digest(text);
  assert.deepEqual(Object.keys(read).sort(), [
    'auth.users',
    LESSONS,
    'sequence public.students_code_seq',
  ]);
  assert.deepEqual([read[LESSONS]?.rows, read['auth.users']?.rows], [2, 0]);
  assert.deepEqual(read['sequence public.students_code_seq'], {
    rows: 0,
    print: '5000 true',
    columns: '',
  });
});

test('the print is the sum of the first 16 bytes of every sha256, modulo 2^128', async () => {
  const half = (line: string): bigint =>
    BigInt(`0x${createHash('sha256').update(`id, note\0${line}`).digest('hex').slice(0, 32)}`);
  const lines = Array.from({ length: 9 }, (_, n) => `${n}\tnote`);
  const sum = lines.map(half).reduce((a, b) => a + b, 0n) % 2n ** 128n;
  const read = await lessons(...lines.map((line) => line.split('\t')));
  assert.equal(BigInt(`0x${read[LESSONS]?.print ?? ''}`), sum);
  assert.equal(read[LESSONS]?.print.length, 32);
});

test('the order of the rows does not count', async () => {
  const read = await lessons(A, B, C);
  assert.equal(read[LESSONS]?.rows, 3);
  assert.deepEqual(read, await lessons(C, A, B));
});

test('one changed value, or a row doubled in the place of another, is seen', async () => {
  const whole = await lessons(A, B, C);
  for (const other of [
    [A, B, ['3', '']],
    [A, B, ['3', 'N']],
    [A, A, C],
    [B, B, C],
    [A, ['2', 'second '], C],
  ]) {
    const read = await lessons(...other);
    assert.equal(read[LESSONS]?.rows, 3);
    assert.notEqual(read[LESSONS].print, whole[LESSONS]?.print, JSON.stringify(other));
  }
});

test('two rows added twice do not cancel out', async () => {
  const [none, twice] = [await lessons(C), await lessons(C, A, A)];
  assert.notEqual(none[LESSONS]?.print, twice[LESSONS]?.print);
});

test('the same values under other columns are another table', async () => {
  const named = (columns: string): Promise<RowsDigest> =>
    digest(aDataText().table(LESSONS, columns, [A]).build());
  const [one, other] = [await named('id, note'), await named('note, id')];
  assert.notEqual(one[LESSONS]?.print, other[LESSONS]?.print);
  // Told apart from the rows, so that the comparison can say which of the two it is.
  assert.deepEqual([one[LESSONS]?.columns, other[LESSONS]?.columns], ['id, note', 'note, id']);
});

test('a counter that was set back, or never used, is another counter', async () => {
  const at = async (last: number, called: boolean): Promise<string | undefined> => {
    const text = aDataText().table(LESSONS, 'id, note', []).counter('public.s', last, called);
    const read = await digest(text.build());
    return read['sequence public.s']?.print;
  };
  assert.deepEqual(
    [await at(7, true), await at(6, true), await at(7, false), await at(-1, true)],
    ['7 true', '6 true', '7 false', '-1 true'],
  );
});

test('a table that comes in two parts counts as one', async () => {
  const parts = aDataText().table(LESSONS, 'id, note', [A]).table(LESSONS, 'id, note', [B, C]);
  const read = await digest(parts.build());
  assert.equal(read[LESSONS]?.rows, 3);
  assert.deepEqual(read, await lessons(A, B, C));
});

test('two files one after the other are read as one text', async () => {
  const wa = aDataText()
    .table('wa_import.dict', 'k', [['a']])
    .build();
  const read = await digest(aDataText().table(LESSONS, 'id, note', [A]).build() + wa);
  assert.deepEqual(Object.keys(read), [LESSONS, 'wa_import.dict']);
});
