import { userRoleSchema } from '@ab/catalog';
import { meQueryOptions, permissionsView } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, useMeActor } from '@ab/mobile-kit';
import type { CrmViewer } from './crm.types';

/** Who reads the inbox: role and keys from /auth/me (nothing granted until it answers). */
export function useCrmViewer(): CrmViewer {
  const me = useQuery(meQueryOptions(call)).data;
  const actor = useMeActor();
  const { permissions, can } = permissionsView(me);
  const role = userRoleSchema.safeParse(actor?.role).data ?? null;
  return { id: actor?.id ?? null, role, keys: permissions, can };
}
