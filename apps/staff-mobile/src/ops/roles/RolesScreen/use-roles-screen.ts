import { useQuery } from '@tanstack/react-query';
import { rolesQuery } from '@/ops/roles/role-calls';
import type { RolesScreenState } from './RolesScreen.types';

export function useRolesScreen(): RolesScreenState {
  const query = useQuery(rolesQuery);
  return {
    roles: query.data,
    loading: query.isPending,
    failed: !query.data && query.isError,
    retry: () => void query.refetch(),
  };
}
