import { roleRoutes } from '@ab/catalog';
import { roleCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { queryOptions } from '@tanstack/react-query';

// Every roles call needs roles.manage; the API checks it again on each one.
export const roles = roleCalls(call);

export const rolesQuery = queryOptions({
  queryKey: roleRoutes.list.key.all,
  queryFn: roles.list,
});

export const roleHref = (id: string) => `/more/ops/roles/${id}` as const;
