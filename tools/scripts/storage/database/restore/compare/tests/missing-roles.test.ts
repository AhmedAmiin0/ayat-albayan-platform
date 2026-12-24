// A role that a person made by hand is no part of any copy, so the new database cannot hold its
// rights. Those that only read are told by their number; everything else stays red.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareFolder, migrationsFolder, OBJECTS } from '../../testing/compare/index.ts';
import { start, type Started } from '../../testing/program/index.ts';
import { aTable, defaultRights, schemaText } from '../../testing/schema-text/index.ts';
import { anObject, type ObjectText, rightsOn } from '../../testing/schema-text/index.ts';
import { rolesSchema } from '../answers.schemas.ts';

const GOOD = 'the restored database is the copy: 0 differences';
const TABLE = 'TABLE lessons';
const [own, later] = [rightsOn(TABLE, 'anon', 'service_role'), defaultRights('postgres', 'anon')];

const plus = (object: ObjectText, ...lines: string[]): ObjectText => ({
  ...object,
  sql: `${object.sql}${lines.map((line) => `${line}\n`).join('')}`,
});
const only = (sql: string, over: Partial<ObjectText> = {}): ObjectText => ({
  ...anObject({ type: 'ACL', name: 'TABLE quiet', sql: `${sql}\n` }),
  ...over,
});
const LATER = 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT';

const compared = (copy: ObjectText[], target: ObjectText[], roles?: string): Started => {
  const texts = {
    'copy-schema.sql': schemaText(...OBJECTS, ...copy),
    'target-schema.sql': schemaText(...OBJECTS, ...target),
    ...(roles === undefined ? {} : { 'roles.txt': roles }),
  };
  const env = { MIGRATIONS_DIR: migrationsFolder() };
  return start('compare/cli.ts', { args: [compareFolder(texts)], env });
};

test('a reader made by hand: green, and one yellow line with the number of its rights', () => {
  const copy = [
    plus(own, 'GRANT SELECT ON TABLE public.lessons TO a_reader;'),
    plus(later, `${LATER} SELECT ON TABLES TO a_reader;`),
    only('GRANT SELECT ON TABLE public.quiet TO a_reader;'),
    only('GRANT USAGE ON SCHEMA public TO "odd-reader";', { name: 'SCHEMA public', schema: '-' }),
    only('GRANT SELECT,USAGE ON SEQUENCE public.s TO a_reader;', { name: 'SEQUENCE s' }),
  ];
  const { status, lines } = compared(copy, [own, later]);
  assert.equal(status, 0, lines.join('\n'));
  assert.equal(lines.at(-1), GOOD);
  const yellow = lines.filter((line) => line.startsWith('::'));
  assert.deepEqual(yellow, [
    '::warning::5 rights to read belong to 2 roles that somebody made by hand and that this' +
      ' database does not have: make them again (docs/backups.md)',
  ]);
  assert.doesNotMatch(lines.join('\n'), /reader/);
});

test('without such a role there is no yellow line', () => {
  const { status, lines } = compared([own, later], [own, later]);
  assert.deepEqual([status, lines.at(-1)], [0, GOOD]);
  assert.ok(lines.every((line) => !line.startsWith('::')));
});

test('a right of a role that this database has stays red, also one to read', () => {
  const read = (role: string): ObjectText =>
    plus(own, `GRANT SELECT ON TABLE public.lessons TO ${role};`);
  for (const [copy, target] of [
    [[read('authenticated')], [own]],
    [[own], [read('authenticated')]],
    [[own], [rightsOn(TABLE, 'service_role')]],
    [[rightsOn(TABLE, 'service_role')], [own]],
  ] as const) {
    const { status, lines } = compared([...copy], [...target]);
    assert.equal(status, 1);
    assert.equal(lines.at(-1), '- rights: ACL TABLE lessons (public): different');
  }
  const { status } = compared(
    [read('a_reader')],
    [own],
    'anon\nauthenticated\nservice_role\na_reader\n',
  );
  assert.equal(status, 1, 'the role was made again, its right was not');
});

test('a right to change something is red, whoever has it', () => {
  const session = (sql: string): string =>
    `SET SESSION AUTHORIZATION postgres;\n${sql}\nRESET SESSION AUTHORIZATION;`;
  for (const line of [
    'GRANT ALL ON TABLE public.lessons TO a_reader;',
    'GRANT SELECT,INSERT ON TABLE public.lessons TO a_reader;',
    'GRANT SELECT(id) ON TABLE public.lessons TO a_reader;',
    'GRANT SELECT ON TABLE public.lessons TO a_reader WITH GRANT OPTION;',
    'GRANT UPDATE ON TABLE public.lessons TO a_reader;',
    session('GRANT SELECT ON TABLE public.lessons TO a_reader;'),
  ])
    assert.equal(compared([plus(own, line)], [own]).status, 1, line);
  assert.equal(compared([plus(later, `${LATER} ALL ON TABLES TO a_reader;`)], [later]).status, 1);
});

test('only rights are read so: a function that holds such a line is compared whole', () => {
  const holds = plus(aTable('notes'), 'GRANT SELECT ON TABLE public.lessons TO a_reader;');
  assert.equal(compared([holds], [aTable('notes')]).status, 1);
});

test('a list of roles without the three of Supabase is no answer', () => {
  const ROLES = ['anon', 'authenticated', 'service_role'];
  assert.deepEqual(rolesSchema.parse(`${ROLES.join('\n')}\nodd role\n`), [...ROLES, 'odd role']);
  for (const role of ROLES) {
    const text = ROLES.filter((one) => one !== role).join('\n');
    assert.equal(rolesSchema.safeParse(text).success, false, role);
    assert.equal(compared([own], [own], text).status, 1);
  }
  assert.equal(compared([own], [own], '').status, 1);
});
