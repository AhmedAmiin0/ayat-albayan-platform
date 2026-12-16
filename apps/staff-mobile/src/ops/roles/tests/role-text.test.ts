import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { aRole } from '@/ops/roles/testing/role.builder';
import {
  areaTitle,
  grantText,
  kindHint,
  roleErrorText,
  roleName,
  roleSummary,
} from '@/ops/roles/role-text';

const P = t.permissions.page;
const conflict = (code: string) => new ApiError(409, { code });

test('the role is named in the UI language (Arabic here)', () => {
  expect(roleName(aRole().build())).toBe('مشرف');
});

test('the summary says custom or system, the base role and the grant count', () => {
  const custom = aRole().grants(['leads.read', 'leads.write']).build();
  const count = P.permissionsCount.replace('{n}', '2');
  expect(roleSummary(custom)).toBe(`${P.custom} · ${t.activity.roles.assistant} · ${count}`);
  const teacher = aRole().system('teacher').build();
  expect(roleSummary(teacher)).toContain(P.system);
});

test('each kind says what may change; a custom role says nothing', () => {
  expect(kindHint('fixedAdmin')).toBe(P.adminAll);
  expect(kindHint('portal')).toBe(P.portalFixed);
  expect(kindHint('editable')).toBe(P.systemEditable);
  expect(kindHint('custom')).toBeUndefined();
});

test('a refusal is said in words; anything else is the generic failure', () => {
  expect(roleErrorText(conflict('self_lockout'))).toBe(P.errors.self_lockout);
  expect(roleErrorText(conflict('permission_not_held'))).toBe(P.errors.permission_not_held);
  expect(roleErrorText(conflict('who_knows'))).toBe(P.errors.generic);
  expect(roleErrorText(new Error('offline'))).toBe(P.errors.generic);
});

test('every refusal with its own words is said; generic is never a code', () => {
  expect(roleErrorText(conflict('role_in_use'))).toBe(P.errors.role_in_use);
  expect(roleErrorText(conflict('not_system_role'))).toBe(P.errors.not_system_role);
  expect(roleErrorText(conflict('generic'))).toBe(P.errors.generic);
});

test('an area is titled by its own words', () => {
  expect(areaTitle('finance')).toBe(t.permissions.areas.finance);
  expect(areaTitle('self')).toBe(t.permissions.areas.self);
});

test('a grant has its label and, for some, a hint', () => {
  expect(grantText('people.edit')).toEqual({
    label: t.permissions.items['people.edit'],
    hint: t.permissions.hints['people.edit'],
  });
  expect(grantText('leads.read')).toEqual({
    label: t.permissions.items['leads.read'],
    hint: undefined,
  });
});
