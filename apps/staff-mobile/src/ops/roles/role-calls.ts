import { roleRoutes } from '@ab/catalog';
import { roleCalls, routeQuery } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

// Every roles call needs roles.manage; the API checks it again on each one.
export const roles = roleCalls(call);

export const rolesQuery = routeQuery(call, roleRoutes.list, {});

export const roleHref = (id: string) => `/more/ops/roles/${id}` as const;
