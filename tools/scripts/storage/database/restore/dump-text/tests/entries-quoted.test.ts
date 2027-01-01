// Text inside quotes can look like the frame of the dump. It never is.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aFunction,
  anObject,
  aPolicy,
  aTable,
  schemaText,
  type ObjectText,
} from '../../testing/schema-text/index.ts';
import { type DumpEntry, readEntries } from '../index.ts';

const HEADER = '\n--\n-- Name: other; Type: TABLE; Schema: public; Owner: postgres\n--\n\n';
const END = '\n--\n-- PostgreSQL database dump complete\n--\n\n\\unrestrict n2\n\n';
const SET = "\nSET default_tablespace = '';\n\n";

const read = (...objects: ObjectText[]): DumpEntry[] => readEntries(schemaText(...objects));

test('a function whose body holds a header, the end of a dump or a setting is one object', () => {
  for (const inside of [HEADER, END, SET, `it's ${HEADER}`, `"${HEADER}`, `$1 $x$${HEADER}`]) {
    const all = read(aFunction('f()', inside), aTable('last'));
    assert.deepEqual(
      all.map(({ name }) => name),
      ['f()', 'last'],
      inside,
    );
    const body = all[0]?.body ?? '';
    assert.ok(body.includes(inside));
    assert.match(body, /OWNER TO postgres;$/);
  }
});

test('the quote with a name between its dollar signs ends only at the same name', () => {
  const sql = `CREATE FUNCTION public.f() RETURNS text\n    AS $_$ select '$$'; ${HEADER} $_$;\n`;
  const all = read(anObject({ name: 'f()', type: 'FUNCTION', sql }), aTable('last'));
  assert.equal(all.length, 2);
  assert.ok(all[0]?.body.includes('$$'));
});

test('a comment on a table, and a name in quotes, over more than one line', () => {
  const texts = [
    `COMMENT ON TABLE public.t IS 'it''s ${HEADER} here';\n`,
    `CREATE INDEX "my ${HEADER} "" index" ON public.t USING btree (id);\n`,
  ];
  for (const sql of texts)
    assert.equal(
      read(anObject({ name: 't', type: 'COMMENT', sql }), aTable('last')).length,
      2,
      sql,
    );
});

test('a quote sign in a header or in a comment line opens nothing', () => {
  const policy = { ...aPolicy('t', 'p'), name: `t it's "mine $$` };
  const plain = anObject({
    name: 'public',
    type: 'SCHEMA',
    sql: "-- *not* creating schema, since it's there\n",
  });
  assert.deepEqual(
    read(policy, plain, aTable('last')).map(({ name }) => name),
    [`t it's "mine $$`, 'public', 'last'],
  );
});

test('a text that stops before the last lines of a dump is refused', () => {
  const whole = schemaText(aFunction('f()', '\nselect secret;\n'), aTable('last'));
  for (const sign of [
    'secret',
    '$$;',
    '--\n-- Name: last',
    '--\n-- PostgreSQL database dump complete',
  ]) {
    const cut = whole.slice(0, whole.lastIndexOf(sign));
    assert.throws(() => readEntries(cut), { message: 'the text ends in the middle of an object' });
  }
});

test('5 MB of functions are read in a moment', () => {
  const body = `\n${"-- it's a line of a function\n".repeat(50)}`;
  const many = Array.from({ length: 3000 }, (_, n) => aFunction(`f${n}()`, body));
  const text = schemaText(...many);
  const from = performance.now();
  assert.equal(readEntries(text).length, many.length);
  assert.ok(text.length > 4_000_000 && performance.now() - from < 2000);
});
