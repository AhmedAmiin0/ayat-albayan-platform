import { describe, expect, it } from 'vitest';
import type { RoleView, StaffUserView } from '@/features/people/roles/api';
import { anyFailed, anyPending, rolesPanels } from '@/features/people/roles/RolesPage/roles-panels';

const ROLE: RoleView = {
  id: 'r1',
  key: 'teacher',
  name_ar: 'دور',
  name_en: null,
  base_role: 'teacher',
  is_system: false,
  permissions: [],
  users: 0,
};
const USER: StaffUserView = { id: 'u1', full_name: 'مستخدم', role: 'teacher', role_id: 'r1' };

describe('rolesPanels: only the open tab has a list', () => {
  it('the roles tab carries the roles only', () => {
    expect(rolesPanels('roles', { roles: [ROLE], users: [USER] })).toEqual({ rolesList: [ROLE] });
  });

  it('the users tab carries the users with the role choices', () => {
    const panels = rolesPanels('users', { roles: [ROLE], users: [USER] });
    expect(panels).toEqual({ usersList: { roles: [ROLE], users: [USER] } });
  });

  it('the users tab has no list until the users load, and none before the roles do', () => {
    expect(rolesPanels('users', { roles: [ROLE] })).toEqual({ usersList: undefined });
    expect(rolesPanels('users', { users: [USER] })).toEqual({ usersList: undefined });
  });

  it('any failed or pending query counts', () => {
    expect(anyFailed([{ isError: false }, { isError: true }])).toBe(true);
    expect(anyFailed([{ isError: false }])).toBe(false);
    expect(anyPending([{ isPending: false }, { isPending: true }])).toBe(true);
    expect(anyPending([])).toBe(false);
  });
});
