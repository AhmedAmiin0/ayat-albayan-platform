import { permissionsView } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { meQuery } from '@ab/web-kit';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import type { CrmViewer } from './crm-inbox.types';

/** `on` false (the section is off): nothing is asked, only a cached /auth/me is read. */
export function useCrmViewer(on = true): CrmViewer {
  const mode = useInboxMode();
  const me = useQuery({ ...meQuery, enabled: on }).data;
  const { permissions, can } = permissionsView(me);
  return { id: me?.id ?? null, role: me?.role ?? mode, keys: permissions, can };
}
