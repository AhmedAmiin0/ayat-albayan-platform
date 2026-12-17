import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { rolesQuery } from '@/ops/roles/role-calls';
import { roleName, roleSummary } from '@/ops/roles/role-text';
import type { RoleScreenState } from './RoleScreen.types';

/** One role out of the GET /roles list (there is no GET /roles/:id). */
export function useRoleScreen(): RoleScreenState {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useQuery(rolesQuery);
  const role = query.data?.find((r) => r.id === id);
  return {
    role,
    title: role ? roleName(role) : t.permissions.page.editRole,
    subtitle: role ? roleSummary(role) : undefined,
    missing: query.isSuccess && !role,
    loading: query.isPending,
    failed: !query.data && query.isError,
    retry: () => void query.refetch(),
    back: () => backWithin('/more/ops/roles'),
  };
}
