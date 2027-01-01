import assert from 'node:assert/strict';
import { existsSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { aDataText } from '../../testing/data-text.builder.ts';
import { folderOf, start } from '../../testing/program/index.ts';
import { rowsDigestSchema } from '../index.ts';

const PROGRAM = 'dump-text/rows-cli.ts';
const TEXT = aDataText()
  .table('public.t', 'a, b', [
    ['1', 'secret'],
    ['2', null],
  ])
  .counter('public.s', 41)
  .build();

test('the digest is written to the file, and the log stays empty', () => {
  const out = join(folderOf({}), 'rows.json');
  const { status, log } = start(PROGRAM, { args: [out], input: TEXT });
  assert.deepEqual([status, log], [0, '']);
  const read = rowsDigestSchema.parse(JSON.parse(readFileSync(out, 'utf8')));
  assert.equal(read['public.t']?.rows, 2);
  assert.equal(read['sequence public.s']?.print, '41 true');
});

test('the bytes arrive as they are', () => {
  const [head = '', tail = ''] = TEXT.split('secret');
  const prints = [0xff, 0xfe].map((byte) => {
    const out = join(folderOf({}), 'rows.json');
    const input = Buffer.concat([Buffer.from(head), Buffer.from([byte]), Buffer.from(tail)]);
    assert.equal(start(PROGRAM, { args: [out], input }).status, 0);
    return readFileSync(out, 'utf8');
  });
  assert.notEqual(prints[0], prints[1]);
});

test('an empty text and half a text are red: one sentence, no file', () => {
  const rows: [string, string][] = [
    ['', '::error::there is no table in this text'],
    [TEXT.slice(0, TEXT.indexOf('secret')), '::error::the text ends in the middle of a table'],
  ];
  for (const [input, sentence] of rows) {
    const out = join(folderOf({}), 'rows.json');
    const { status, lines, log } = start(PROGRAM, { args: [out], input });
    assert.deepEqual([status, lines, log], [1, [sentence], `${sentence}\n`]);
    assert.equal(existsSync(out), false);
  }
});

test('any other fault is red too, and only its kind and its place are said', () => {
  const out = join(folderOf({}), 'no such folder', 'rows.json');
  const { status, lines, log } = start(PROGRAM, { args: [out], input: TEXT });
  assert.equal(status, 1);
  assert.match(lines[0] ?? '', /^::error::unexpected fault: Error ENOENT$/);
  assert.match(log, /rows-cli\.ts/);
  assert.doesNotMatch(log, /no such folder/);
});

test('it also runs when its folder is reached through a link', () => {
  const folder = folderOf({});
  const out = join(folder, 'rows.json');
  symlinkSync(new URL('../..', import.meta.url), join(folder, 'restore'));
  start(join(folder, 'restore', PROGRAM), { args: [out], input: TEXT });
  assert.equal(existsSync(out), true);
});
