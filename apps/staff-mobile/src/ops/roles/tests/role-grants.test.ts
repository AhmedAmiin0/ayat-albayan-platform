import { permissionGroups, type Permission } from '@ab/catalog';
import { aRole } from '@/ops/roles/testing/role.builder';
import {
  areaFull,
  canReset,
  grantRows,
  grantsChanged,
  grantsLocked,
  replaceRole,
  resetStep,
  roleKind,
  toggleArea,
  toggleGrant,
} from '@/ops/roles/role-grants';

const people = permissionGroups()[0];
const keys: readonly Permission[] = people?.keys ?? [];
const [first, second] = keys;

test('a role is fixed admin, family portal, editable system or custom', () => {
  expect(roleKind(aRole().system('admin').build())).toBe('fixedAdmin');
  expect(roleKind(aRole().system('guardian').build())).toBe('portal');
  expect(roleKind(aRole().system('student').build())).toBe('portal');
  expect(roleKind(aRole().system('teacher').build())).toBe('editable');
  expect(roleKind(aRole().system('sales').build())).toBe('editable');
  expect(roleKind(aRole().build())).toBe('custom');
});

test('a custom role whose key looks like a system key is still custom', () => {
  expect(roleKind({ ...aRole().build(), key: 'admin' })).toBe('custom');
});

test('only fixed roles lock their grants; only editable system roles reset', () => {
  expect(grantsLocked('fixedAdmin')).toBe(true);
  expect(grantsLocked('portal')).toBe(true);
  expect(grantsLocked('editable')).toBe(false);
  expect(grantsLocked('custom')).toBe(false);
  expect(canReset('editable')).toBe(true);
  expect(canReset('custom')).toBe(false);
  expect(canReset('fixedAdmin')).toBe(false);
});

test('restore is offered to editable system roles, then asks', () => {
  expect(resetStep('editable', false)).toBe('offer');
  expect(resetStep('editable', true)).toBe('asking');
  expect(resetStep('custom', true)).toBe('hidden');
  expect(resetStep('fixedAdmin', false)).toBe('hidden');
});

test('a grant toggles on and off and keeps the catalogue order', () => {
  if (!first || !second) throw new Error('catalogue has no people area');
  expect(toggleGrant([second], first)).toEqual([first, second]);
  expect(toggleGrant([first, second], first)).toEqual([second]);
});

test('an area is full only with all its grants; toggling selects all unless all are held', () => {
  if (!first) throw new Error('catalogue has no people area');
  expect(areaFull([], keys)).toBe(false);
  expect(areaFull([first], keys)).toBe(false);
  expect(areaFull(keys, keys)).toBe(true);
  expect(areaFull([], [])).toBe(false);
  expect(toggleArea([first], keys)).toEqual(keys);
  expect(toggleArea(keys, keys)).toEqual([]);
});

test('toggling an area leaves grants of other areas alone', () => {
  const other = permissionGroups()[1]?.keys[0];
  if (!other) throw new Error('catalogue has one area');
  expect(toggleArea([other], keys)).toEqual([...keys, other]);
});

test('grants changed ignores order', () => {
  if (!first || !second) throw new Error('catalogue has no people area');
  expect(grantsChanged([first, second], [second, first])).toBe(false);
  expect(grantsChanged([first], [first, second])).toBe(true);
  expect(grantsChanged([first], [second])).toBe(true);
});

test('the rows are each area then its grants, self left out', () => {
  if (!people || !first) throw new Error('catalogue has no people area');
  const rows = grantRows(permissionGroups());
  expect(rows[0]).toEqual({ kind: 'area', id: `area:${people.area}`, area: people.area, keys });
  expect(rows[1]).toEqual({ kind: 'grant', id: `grant:${first}`, key: first });
  const total = permissionGroups().reduce((n, g) => n + 1 + g.keys.length, 0);
  expect(rows).toHaveLength(total);
});

test('a saved role replaces its row and leaves the others', () => {
  const a = aRole().id('a').build();
  const b = aRole().id('b').build();
  const saved = aRole().id('b').grants(['leads.read']).build();
  expect(replaceRole([a, b], saved)).toEqual([a, saved]);
  expect(replaceRole(undefined, saved)).toBeUndefined();
});
