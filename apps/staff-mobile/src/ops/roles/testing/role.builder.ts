import type { Permission, RoleView, UserRole } from '@ab/catalog';

/** A role as GET /roles answers it: a custom assistant role with no grants unless told. */
export function aRole() {
  const role: RoleView = {
    id: '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11',
    key: 'custom-0a1b2c3d',
    name_ar: 'مشرف',
    name_en: 'Supervisor',
    base_role: 'assistant',
    is_system: false,
    permissions: [],
    users: 0,
  };
  const builder = {
    id: (id: string) => {
      role.id = id;
      return builder;
    },
    named: (nameAr: string) => {
      role.name_ar = nameAr;
      return builder;
    },
    system: (key: UserRole) => {
      Object.assign(role, { key, base_role: key, is_system: true });
      return builder;
    },
    grants: (permissions: Permission[]) => {
      role.permissions = permissions;
      return builder;
    },
    users: (users: number) => {
      role.users = users;
      return builder;
    },
    build: (): RoleView => ({ ...role, permissions: [...role.permissions] }),
  };
  return builder;
}
