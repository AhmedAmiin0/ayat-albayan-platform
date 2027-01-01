// The rows of a database as `pg_dump --data-only` writes them:
// `aDataText().table('public.lessons', 'id, note', [['1', null]]).counter('public.s', 7).build()`.
import type { DataTextBuilder, Row } from './data-text.types.ts';
import { framed, header } from './schema-text/index.ts';

const ESCAPES: Readonly<Record<string, string>> = {
  '\\': String.raw`\\`,
  '\b': String.raw`\b`,
  '\f': String.raw`\f`,
  '\n': String.raw`\n`,
  '\r': String.raw`\r`,
  '\t': String.raw`\t`,
  '\v': String.raw`\v`,
};

/** One value as COPY writes it; null is an empty field of the table. */
const field = (value: string | null): string =>
  value === null
    ? String.raw`\N`
    : value.replaceAll(/[\\\b\f\n\r\t\v]/g, (sign) => ESCAPES[sign] ?? sign);

const rowLine = (row: Row): string => row.map(field).join('\t');

const tagOf = (name: string): string => name.slice(name.indexOf('.') + 1).replaceAll('"', '');
const schemaOf = (name: string): string => name.slice(0, name.indexOf('.')).replaceAll('"', '');

const entry = (lead: string, name: string, type: string): string =>
  header(`${lead}${tagOf(name)}; Type: ${type}; Schema: ${schemaOf(name)}; Owner: postgres`);

function tableText(name: string, columns: string, rows: readonly Row[]): string {
  const list = columns === '' ? '' : `(${columns})`;
  const lines = rows.map((row) => `${rowLine(row)}\n`).join('');
  const copy = `COPY ${name} ${list} FROM stdin;\n${lines}`;
  return `${entry('Data for Name: ', name, 'TABLE DATA')}${copy}\\.\n\n\n`;
}

function counterText(name: string, last: number, called: boolean): string {
  const set = `SELECT pg_catalog.setval('${name.replaceAll("'", "''")}', ${last}, ${String(called)});\n`;
  return `${entry('Name: ', name, 'SEQUENCE SET')}${set}\n\n`;
}

function builder(body: string): DataTextBuilder {
  const and = (text: string): DataTextBuilder => builder(body + text);
  return {
    table: (name, columns, rows) => and(tableText(name, columns, rows)),
    counter: (name, last, called = true) => and(counterText(name, last, called)),
    raw: (text) => and(text),
    build: () => framed(body),
  };
}

export const aDataText = (): DataTextBuilder => builder('');
