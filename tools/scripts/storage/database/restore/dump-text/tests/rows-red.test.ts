// A text that is not whole must never look like a small database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aDataText } from '../../testing/data-text.builder.ts';
import { linesOf, readRows, type RowsDigest } from '../index.ts';

async function* once(text: string): AsyncGenerator<string> {
  yield await Promise.resolve(text);
}

const digest = (text: string): Promise<RowsDigest> => readRows(linesOf(once(text)));
const whole = aDataText()
  .table('public.t', 'a', [['secret'], ['other']])
  .build();

test('a text that ends inside a table is refused', async () => {
  const cut = whole.slice(0, whole.indexOf('other'));
  await assert.rejects(digest(cut), { message: 'the text ends in the middle of a table' });
});

test('a text that stops between two tables is refused: it looks like a smaller database', async () => {
  const text = aDataText()
    .table('public.t', 'a', [['1']])
    .table('public.next', 'a', [['1']])
    .counter('public.s', 4711)
    .build();
  const message = 'the text ends before the last line of a dump';
  for (const sign of [
    '--\n-- Data for Name: next',
    '--\n-- Name: s',
    '--\n-- PostgreSQL database d',
  ]) {
    const cut = text.slice(0, text.lastIndexOf(sign));
    await assert.rejects(digest(cut), { message }, sign);
  }
  await assert.rejects(digest(text + text.slice(0, text.lastIndexOf('--\n-- Name: s'))), {
    message,
  });
});

test('a counter that is cut in the middle is refused', async () => {
  const text = aDataText().table('public.t', 'a', []).counter('public.s', 4711).build();
  await assert.rejects(digest(text.slice(0, text.indexOf('711'))), {
    message: 'the text holds a line of a kind that this program does not know',
  });
});

test('no table at all is refused', async () => {
  for (const text of ['', '\n', aDataText().build(), aDataText().counter('public.s', 1).build()])
    await assert.rejects(digest(text), { message: 'there is no table in this text' });
});

test('a line that nobody knows is refused, and its words stay out of the sentence', async () => {
  const strange = [
    "INSERT INTO public.t VALUES ('secret');",
    'COPY public.t (secret) TO stdout;',
    'COPY secret (a) FROM stdin;',
    'secret',
    String.raw`\echo secret`,
    // Its rows are no part of a copy, so load.sh would leave it empty.
    'REFRESH MATERIALIZED VIEW public.secret;',
  ];
  for (const line of strange) {
    const text = aDataText().raw(`${line}\n`).table('public.t', 'a', []).build();
    await assert.rejects(digest(text), (error: Error) => {
      assert.match(
        error.message,
        /^the text holds a line of a kind that this program does not know$/,
      );
      return true;
    });
  }
});
