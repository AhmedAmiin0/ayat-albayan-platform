import type { Permission } from '@ab/catalog';
import { useQuery } from '@tanstack/react-query';
import { unreadCountQuery, useInboxLive } from '@/features/messaging/inbox';

/** 0 while loading, on error or without inbox.read (no request); the shell puts it in the tab title. */
export function useSalesUnread(can: (permission: Permission) => boolean): number {
  const enabled = can('inbox.read');
  useInboxLive();
  const q = useQuery(unreadCountQuery(enabled));
  // inbox.read lost mid-session: the disabled query keeps its cached count, which must not show.
  return enabled ? (q.data ?? 0) : 0;
}
