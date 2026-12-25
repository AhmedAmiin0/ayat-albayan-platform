import type { Permission, RoleView } from '@ab/catalog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { roles, rolesQuery } from './role-calls';
import { replaceRole } from './role-grants';
import type { RoleNotice } from './role.schemas';

interface GrantsSave {
  id: string;
  permissions: Permission[];
  /** What the role held when the change began. */
  seen: Permission[];
}

/**
 * PATCH /roles/:id (grants only: names change on the website) and POST /roles/:id/reset. The
 * answer is the role as saved, so it replaces that row in the cached list.
 */
export function useRoleWrites(done: (notice: RoleNotice) => void) {
  const client = useQueryClient();
  const settle = (notice: RoleNotice) => (view: RoleView) => {
    client.setQueryData<RoleView[]>(rolesQuery.queryKey, (list) => replaceRole(list, view));
    done(notice);
  };
  const save = useMutation({
    mutationFn: ({ id, ...grants }: GrantsSave) => roles.update(id, grants),
    onSuccess: settle('saved'),
  });
  const reset = useMutation({ mutationFn: roles.reset, onSuccess: settle('resetDone') });
  return {
    save: (input: GrantsSave) => {
      reset.reset();
      save.mutate(input);
    },
    reset: (id: string) => {
      save.reset();
      reset.mutate(id);
    },
    saving: save.isPending,
    resetting: reset.isPending,
    error: save.error ?? reset.error,
  };
}
