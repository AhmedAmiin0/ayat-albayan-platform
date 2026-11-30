import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import type { RoleView } from '@/features/people/roles/api';
import { baseRoleOf, roleDialogView } from './role-dialog-view';

const P = t.permissions.page;

const role = (over: Partial<RoleView> = {}): RoleView => ({
  id: 'r1',
  key: 'custom-1',
  name_ar: 'دور',
  name_en: null,
  base_role: 'admin',
  is_system: false,
  permissions: [],
  users: 0,
  ...over,
});

describe('roleDialogView', () => {
  it('a new role: the new title, the base role hint, nothing to delete or reset', () => {
    expect(roleDialogView(null)).toEqual({
      title: P.newRole,
      hint: undefined,
      baseHint: P.baseRoleHint,
      canDelete: false,
      fixedGrants: false,
      resettable: null,
    });
  });

  it('a custom role can be deleted and its base role is fixed', () => {
    const view = roleDialogView(role());
    expect(view).toMatchObject({ title: P.editRole, baseHint: P.baseRoleFixed, canDelete: true });
  });

  it('the system admin role has fixed grants, the all-rights hint and no delete', () => {
    const view = roleDialogView(role({ key: 'admin', is_system: true }));
    expect(view).toMatchObject({ hint: P.adminAll, fixedGrants: true, canDelete: false });
  });

  it('the portal roles have fixed grants and their own hint', () => {
    expect(roleDialogView(role({ key: 'guardian', is_system: true })).hint).toBe(P.portalFixed);
  });

  it('an editable system role can be reset and says so', () => {
    const teacher = role({ key: 'teacher', base_role: 'teacher', is_system: true });
    expect(roleDialogView(teacher)).toMatchObject({
      hint: P.systemEditable,
      resettable: teacher,
      canDelete: false,
    });
  });
});

describe('baseRoleOf', () => {
  it('keeps a staff role and falls back to admin for anything else', () => {
    expect(baseRoleOf('sales')).toBe('sales');
    expect(baseRoleOf('guardian')).toBe('admin');
  });
});
