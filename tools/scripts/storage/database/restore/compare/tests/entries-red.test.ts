// Which of the differences between the two schema texts turn the test red.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compared, told } from '../../testing/compare/index.ts';
import {
  aFunction,
  aLink,
  anObject,
  aPolicy,
  aTable,
  aTrigger,
  type ObjectText,
  rightsOn,
  rowSecurity,
} from '../../testing/schema-text/index.ts';
import type { Allowed } from '../compare.types.ts';

const FUNCTION = aFunction('f(uuid)');
const inAuth = (object: ObjectText): ObjectText => ({ ...object, schema: 'auth' });
const ofSchema = (type: string, name: string, sql = 'x;\n'): ObjectText => ({
  ...anObject({ type, name, sql }),
  schema: '-',
});

test('in auth only rules and links are red, everything else is counted', () => {
  const rules = [
    aPolicy('users', 'p'),
    aTrigger('users', 't'),
    rowSecurity('users'),
    aLink('users', 'k', 'x'),
  ];
  assert.equal(told(rules.map(inAuth), []).length, 4);
  const rest = [aTable('users'), FUNCTION, rightsOn('TABLE users', 'anon')].map(inAuth);
  const { differences, counted } = compared(rest, []);
  assert.deepEqual(differences, []);
  assert.deepEqual(counted, [
    { type: 'TABLE', fault: 'missing' },
    { type: 'FUNCTION', fault: 'missing' },
    { type: 'ACL', fault: 'missing' },
  ]);
});

test('the rules of a table that only a newer sign-in server has are counted', () => {
  const rulesOf = (table: string): ObjectText[] =>
    [aPolicy(table, 'p'), rowSecurity(table), aLink(table, 'k', 'x')].map(inAuth);
  const own = inAuth(aTable('users'));
  const newer = [own, inAuth(aTable('passkeys')), ...rulesOf('passkeys')];
  const { differences, counted } = compared([own], newer);
  assert.deepEqual(differences, []);
  assert.deepEqual(counted.map(({ type, fault }) => `${type} ${fault}`).toSorted(), [
    'FK CONSTRAINT extra',
    'POLICY extra',
    'ROW SECURITY extra',
    'TABLE extra',
  ]);
  assert.equal(told([own], [own, ...rulesOf('users')]).length, 3, 'on a table of the copy');
  assert.equal(told(newer, [own]).length, 3, 'the other way round they are lost');
  assert.equal(told([], [aTable('passkeys'), rowSecurity('passkeys')]).length, 2, 'in public');
});

test('a schema and its rights belong to that schema, not to none', () => {
  const both = (name: string): ObjectText[] => [
    ofSchema('SCHEMA', name),
    ofSchema('ACL', `SCHEMA ${name}`),
  ];
  assert.deepEqual(told(both('auth'), []), []);
  assert.equal(compared(both('auth'), []).counted.length, 2);
  assert.deepEqual(told(both('public'), []), [
    'structure SCHEMA public: missing',
    'rights ACL SCHEMA public: missing',
  ]);
  assert.equal(told(both('wa_import'), []).length, 2);
});

test('the same name in another schema is another object', () => {
  const { differences, counted } = compared([FUNCTION], [inAuth(FUNCTION)]);
  assert.deepEqual([differences.length, counted], [1, [{ type: 'FUNCTION', fault: 'extra' }]]);
});

test('an allowed difference passes, and only that one', () => {
  const allowed = (over: Partial<Allowed> = {}): Allowed[] => [
    { type: 'FUNCTION', schema: 'public', name: 'f(uuid)', fault: 'missing', reason: 'r', ...over },
  ];
  assert.deepEqual(compared([FUNCTION], [], allowed()), {
    differences: [],
    counted: [],
    allowed: 1,
  });
  const others: Partial<Allowed>[] = [
    { fault: 'extra' },
    { name: 'f()' },
    { type: 'ACL' },
    { schema: 'auth' },
  ];
  for (const over of others) assert.equal(compared([FUNCTION], [], allowed(over)).allowed, 0);
});
