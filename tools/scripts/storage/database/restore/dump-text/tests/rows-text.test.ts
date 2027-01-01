// Values, names and lines that could be taken for something else.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aDataText } from '../../testing/data-text.builder.ts';
import type { Row } from '../../testing/data-text.types.ts';
import { linesOf, readRows, type RowsDigest } from '../index.ts';

async function* parts(...chunks: Buffer[]): AsyncGenerator<string> {
  for (const chunk of chunks) yield await Promise.resolve(chunk.toString('latin1'));
}

const digest = (...chunks: Buffer[]): Promise<RowsDigest> => readRows(linesOf(parts(...chunks)));
const read = (text: string): Promise<RowsDigest> => digest(Buffer.from(text));
const only = (row: Row): string => aDataText().table('public.t', 'a, b', [row]).build();

test('tabs, line ends, a lone backslash and the empty sign are each their own value', async () => {
  const values = [
    null,
    String.raw`\N`,
    'N',
    '',
    '\t',
    String.raw`\t`,
    '\n',
    'n',
    '\r\n',
    '\\',
    '\\.',
  ];
  const prints = await Promise.all(values.map(async (value) => read(only(['1', value]))));
  for (const print of prints) assert.equal(print['public.t']?.rows, 1);
  assert.equal(new Set(prints.map((print) => print['public.t']?.print)).size, values.length);
});

test('a tab inside a value is not the border of two values', async () => {
  assert.notDeepEqual(await read(only(['a\tb', 'c'])), await read(only(['a', 'b\tc'])));
});

test('a value that looks like the end, a table or a header stays a value', async () => {
  const rows: Row[] = [
    ['COPY public.other (id) FROM stdin;', 'x'],
    ['--', '-- Name: other; Type: TABLE; Schema: public; Owner: postgres'],
    ["SELECT pg_catalog.setval('public.other', 1, true);", 'x'],
  ];
  const text = aDataText()
    .table('public.t', 'a, b', rows)
    .table('public.last', 'id', [['1']]);
  const all = await read(text.build());
  assert.deepEqual(
    Object.entries(all).map(([name, { rows: count }]) => [name, count]),
    [
      ['public.t', 3],
      ['public.last', 1],
    ],
  );
});

test('names in quotes, with a dot, a bracket or a quote in them', async () => {
  const names = ['public."order"', 'public."a.b (c)"', '"My ""Own"" Schema"."t; x"'];
  const columns = 'id, "group", "a) FROM stdin;"';
  for (const name of names) {
    const text = aDataText()
      .table(name, columns, [['1', '2', '3']])
      .build();
    assert.equal((await read(text))[name]?.rows, 1, name);
  }
  const counter = aDataText().table('public.t', 'a', []).counter(`public."it's"`, 3);
  assert.deepEqual(Object.keys(await read(counter.build())), [
    'public.t',
    `sequence public."it's"`,
  ]);
});

test('a table without columns still counts its rows', async () => {
  const all = await read(aDataText().table('public.bare', '', [[], []]).build());
  assert.equal(all['public.bare']?.rows, 2);
});

test('bytes that are no valid UTF-8 are told apart, and so are Arabic letters', async () => {
  const [head = '', tail = ''] = only(['1', '@']).split('@');
  const of = (...bytes: number[]): Promise<RowsDigest> =>
    digest(Buffer.concat([Buffer.from(head), Buffer.from(bytes), Buffer.from(tail)]));
  const all = await Promise.all([of(0xff), of(0xfe), of(0xc3), of(0xef, 0xbf, 0xbd)]);
  assert.equal(new Set(all.map((one) => one['public.t']?.print)).size, 4);
  assert.notDeepEqual(await read(only(['1', 'حلقة'])), await read(only(['1', 'حلقه'])));
});

test('only a line feed ends a line', async () => {
  const signs = ['\u0085', '\u2028', '\u2029', '\u001e'];
  const all = await read(
    aDataText()
      .table(
        'public.t',
        'a, b',
        signs.map((s) => [s, 'x']),
      )
      .build(),
  );
  assert.equal(all['public.t']?.rows, signs.length);
});

test('it does not matter where the text is cut on its way', async () => {
  const text = Buffer.from(
    aDataText()
      .table('public.t', 'a, b', [
        ['حلقة', null],
        ['', 'b'],
      ])
      .build(),
  );
  const whole = await digest(text);
  assert.equal(whole['public.t']?.rows, 2);
  for (const size of [1, 2, 7, 64]) {
    const cuts = Array.from({ length: Math.ceil(text.length / size) }, (_, n) => n * size);
    assert.deepEqual(await digest(...cuts.map((at) => text.subarray(at, at + size))), whole);
  }
});
