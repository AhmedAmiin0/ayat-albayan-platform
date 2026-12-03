import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { rolesQuery, staffUsersQuery, type RoleView } from '@/features/people/roles/api';
import type { RolesPageProps } from './RolesPage.types';
import { anyFailed, anyPending, rolesPanels } from './roles-panels';
import { rolesTabs } from './roles-tabs';

/** Needs roles.manage; the API checks it on every call too. */
export function useRolesPage({ tab }: Pick<RolesPageProps, 'tab'>) {
  const roles = useQuery(rolesQuery);
  const users = useQuery(staffUsersQuery);
  // undefined = closed, null = a new role.
  const [editing, setEditing] = useState<RoleView | null | undefined>(undefined);
  const failed = anyFailed([roles, users]);
  return {
    ...rolesPanels(tab, { roles: roles.data, users: users.data }),
    tabs: rolesTabs({ roles: roles.data?.length, users: users.data?.length }),
    loading: anyPending([roles, users]) && !failed,
    failed,
    retry: () => {
      void roles.refetch();
      void users.refetch();
    },
    editing,
    edit: setEditing,
    create: () => setEditing(null),
    close: () => setEditing(undefined),
  };
}
