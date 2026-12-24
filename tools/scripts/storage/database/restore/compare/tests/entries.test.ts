import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compared, told } from '../../testing/compare/index.ts';
import {
  aFunction,
  aLink,
  aPolicy,
  aTable,
  aTrigger,
  defaultRights,
  type ObjectText,
  rightsOn,
  rowSecurity,
} from '../../testing/schema-text/index.ts';

const FUNCTION = aFunction('f(uuid)');
const WHOLE = [
  aTable('lessons'),
  FUNCTION,
  aFunction('f(uuid, text)'),
  rowSecurity('lessons'),
  aPolicy('lessons', 'read_own'),
  aPolicy('lessons', 'read_all'),
  aTrigger('lessons', 'keep'),
  aLink('lessons', 'lessons_teacher_id_fkey', 'teacher'),
  rightsOn('FUNCTION f(uuid)', 'anon', 'service_role'),
  defaultRights('postgres', 'anon'),
  defaultRights('supabase_admin', 'anon'),
];

const without = (type: string, name: string): ObjectText[] =>
  WHOLE.filter((one) => one.type !== type || one.name !== name);

test('the same objects in another order, and rights in another order: nothing to tell', () => {
  const other = [...without('ACL', 'FUNCTION f(uuid)').reverse()];
  other.push(rightsOn('FUNCTION f(uuid)', 'service_role', 'anon'));
  assert.deepEqual(compared(WHOLE, other), { differences: [], counted: [], allowed: 0 });
});

test('each object that is away is told in its own kind', () => {
  const rows: [string, string, string][] = [
    ['ACL', 'FUNCTION f(uuid)', 'rights'],
    ['POLICY', 'lessons read_all', 'policies'],
    ['ROW SECURITY', 'lessons', 'row_security'],
    ['TRIGGER', 'lessons keep', 'triggers'],
    ['FK CONSTRAINT', 'lessons lessons_teacher_id_fkey', 'link_rules'],
    ['FUNCTION', 'f(uuid, text)', 'structure'],
    ['TABLE', 'lessons', 'structure'],
  ];
  for (const [type, name, kind] of rows)
    assert.deepEqual(told(WHOLE, without(type, name)), [
      `${kind} ${type} ${name} (public): missing`,
    ]);
});

test('one right more, one right less, another body, one object more', () => {
  const rights = (...roles: string[]): ObjectText[] => [
    ...without('ACL', 'FUNCTION f(uuid)'),
    rightsOn('FUNCTION f(uuid)', ...roles),
  ];
  const changed = ['rights ACL FUNCTION f(uuid) (public): different'];
  assert.deepEqual(told(WHOLE, rights('anon', 'service_role', 'authenticated')), changed);
  assert.deepEqual(told(WHOLE, rights('service_role')), changed);
  assert.deepEqual(told([FUNCTION], [aFunction('f(uuid)', '\nbegin return new; end ')]), [
    'structure FUNCTION f(uuid) (public): different',
  ]);
  assert.deepEqual(told([], [FUNCTION]), [
    'structure FUNCTION f(uuid) (public): only in the restored database',
  ]);
});

test('later rights of two roles are two objects', () => {
  const others = WHOLE.filter(({ owner }) => owner !== 'supabase_admin');
  const name = 'DEFAULT ACL DEFAULT PRIVILEGES FOR TABLES (public)';
  assert.deepEqual(told(WHOLE, others), [`rights ${name}: missing`]);
});

test('two objects of one name are compared as two, in whatever order they stand', () => {
  const other = aFunction('f(uuid)', '\nbegin return new; end ');
  assert.deepEqual(told([FUNCTION, other], [other, FUNCTION]), []);
  assert.equal(told([FUNCTION, other], [FUNCTION, FUNCTION]).length, 1);
  assert.equal(told([FUNCTION, FUNCTION], [FUNCTION]).length, 1);
});
