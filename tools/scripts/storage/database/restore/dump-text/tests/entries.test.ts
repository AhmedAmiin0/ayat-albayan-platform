import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aFunction,
  anObject,
  aPolicy,
  aTable,
  defaultRights,
  rightsOn,
  rowSecurity,
  schemaText,
  type ObjectText,
} from '../../testing/schema-text/index.ts';
import { type DumpEntry, readEntries } from '../index.ts';

const read = (...objects: ObjectText[]): DumpEntry[] => readEntries(schemaText(...objects));
const names = (entries: DumpEntry[]): string[] =>
  entries.map(({ type, name }) => `${type} ${name}`);

test('every object with its name, type, schema and owner, and the text below its header', () => {
  const all = read(aTable('lessons'), rowSecurity('lessons'));
  const owner = 'ALTER TABLE public.lessons OWNER TO postgres;';
  assert.deepEqual(all, [
    {
      name: 'lessons',
      type: 'TABLE',
      schema: 'public',
      owner: 'postgres',
      body: `CREATE TABLE public.lessons (\n    id uuid NOT NULL\n);\n\n\n${owner}`,
    },
    {
      name: 'lessons',
      type: 'ROW SECURITY',
      schema: 'public',
      owner: 'postgres',
      body: 'ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;',
    },
  ]);
});

test('functions of one name and policies of one table stay apart', () => {
  const objects = [
    aFunction('f(uuid)'),
    aFunction('f(uuid, text)'),
    aPolicy('lessons', 'read_own'),
    aPolicy('lessons', 'read_all'),
  ];
  assert.deepEqual(names(read(...objects)), [
    'FUNCTION f(uuid)',
    'FUNCTION f(uuid, text)',
    'POLICY lessons read_own',
    'POLICY lessons read_all',
  ]);
});

test('the settings before the first table belong to no object, wherever that table stands', () => {
  const [f, t, p] = [aFunction('f()'), aTable('t'), aPolicy('t', 'p')];
  const sorted = (entries: DumpEntry[]): DumpEntry[] =>
    entries.toSorted((a, b) => a.type.localeCompare(b.type));
  const one = sorted(read(f, t, p));
  assert.equal(one.length, 3);
  assert.deepEqual(one, sorted(read(p, f, t)));
  assert.doesNotMatch(JSON.stringify(one), /default_table|restrict|dump complete/);
});

test('rights in another order are the same rights', () => {
  const on = (...roles: string[]): DumpEntry[] => read(rightsOn('FUNCTION f(uuid)', ...roles));
  assert.equal(on('anon', 'service_role').length, 1);
  assert.deepEqual(on('anon', 'service_role'), on('service_role', 'anon'));
  assert.notDeepEqual(on('anon', 'service_role'), on('service_role'));
  const later = (...roles: string[]): DumpEntry[] => read(defaultRights('postgres', ...roles));
  assert.deepEqual(later('anon', 'service_role'), later('service_role', 'anon'));
});

test('a right keeps the role that gave it when the rights are put in order', () => {
  const given = (role: string, right: string): string =>
    `SET SESSION AUTHORIZATION ${role};\nGRANT ${right} ON TABLE public.t TO anon;\n` +
    'RESET SESSION AUTHORIZATION;\n';
  const rights = (...texts: string[]): DumpEntry[] =>
    read(anObject({ name: 'TABLE t', type: 'ACL', sql: texts.join('') }));
  const [a, b] = [given('one', 'SELECT'), given('two', 'INSERT')];
  assert.deepEqual(rights(a, b), rights(b, a));
  assert.notDeepEqual(rights(a, b), rights(given('two', 'SELECT'), given('one', 'INSERT')));
});

test('the order of the lines counts in everything that is no list of rights', () => {
  const [one, other] = [aFunction('f()', '\na;\nb;\n'), aFunction('f()', '\nb;\na;\n')];
  assert.notEqual(read(one)[0]?.body, read(other)[0]?.body);
});

test('a name with a semicolon, a tablespace at the end, and no owner', () => {
  const odd = { ...aPolicy('t', 'p'), name: 't my; Type: TABLE; rule', owner: '-' };
  const placed = { ...aTable('t'), owner: 'postgres; Tablespace: fast' };
  assert.deepEqual(
    read(odd, placed).map(({ name, type, owner }) => [name, type, owner]),
    [
      ['t my; Type: TABLE; rule', 'POLICY', '-'],
      ['t', 'TABLE', 'postgres'],
    ],
  );
});

test('a text without objects gives none', () => {
  assert.deepEqual([readEntries(''), read()], [[], []]);
});
