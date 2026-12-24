import { hash } from 'node:crypto';
import { Red } from './command/index.ts';
import { readCopy } from './copy.ts';
import type { RowsDigest, TableDigest } from './rows.schemas.ts';

const WHOLE = 2n ** 128n;
const COUNTER = /^SELECT pg_catalog\.setval\('((?:[^']|'')+)', (-?\d+), (true|false)\);$/;

const LAST = '-- PostgreSQL database dump complete';

// What pg_dump writes around the rows. Any other line could be a table that was not recognised.
const SKIPPED = /^(?:$|--|SET |\\(?:un)?restrict |SELECT pg_catalog\.set_config\()/;

/** The columns belong to it: the same values under other names are another row. */
function printOf(columns: string, line: string): bigint {
  const whole = hash('sha256', Buffer.from(`${columns}\0${line}`, 'latin1'), 'buffer');
  return (whole.readBigUInt64BE(0) << 64n) | whole.readBigUInt64BE(8);
}

/** The counter that this line sets, if it sets one. */
function counterOf(line: string): [string, TableDigest][] {
  const [, name, last = '', called = ''] = COUNTER.exec(line) ?? [];
  if (name !== undefined)
    return [
      [
        `sequence ${name.replaceAll("''", "'")}`,
        { rows: 0, print: `${last} ${called}`, columns: '' },
      ],
    ];
  if (SKIPPED.test(line)) return [];
  throw new Red('the text holds a line of a kind that this program does not know');
}

/** A table while it is read. */
interface Read {
  readonly rows: number;
  readonly sum: bigint;
  readonly columns: string;
}

/** A sum does not see the order of the rows, but it does see a row that stands there twice. */
const summed = ({ rows, sum, columns }: Read): TableDigest => ({
  rows,
  print: (sum % WHOLE).toString(16).padStart(32, '0'),
  columns,
});

/** `lines`: the text of a data-only dump, one character for each byte (latin1). */
export async function readRows(lines: AsyncIterable<string>): Promise<RowsDigest> {
  const tables = new Map<string, Read>();
  const counters: [string, TableDigest][] = [];
  let comment = '';
  const of = (name: string): Read => tables.get(name) ?? { rows: 0, sum: 0n, columns: '' };
  await readCopy(lines, {
    table: ({ name, columns }) => tables.set(name, { ...of(name), columns }),
    row: ({ name, columns }, line) => {
      const { rows, sum } = of(name);
      tables.set(name, { rows: rows + 1, sum: sum + printOf(columns, line), columns });
    },
    outside: (line) => {
      if (line.startsWith('-- ')) comment = line;
      counters.push(...counterOf(line));
    },
  });
  if (tables.size === 0) throw new Red('there is no table in this text');
  if (comment !== LAST) throw new Red('the text ends before the last line of a dump');
  const sums = [...tables].map(([name, read]) => [name, summed(read)] as const);
  return Object.fromEntries([...sums, ...counters]);
}
