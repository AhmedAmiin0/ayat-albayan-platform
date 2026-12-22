import { crmTagsQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { catalogCalls, useContactsPeople } from '@/features/messaging/contacts/api';
import { chatListsQuery } from '@/features/messaging/inbox';
import type { PickSources } from './bulk-bar.helpers';

/** What the pickers offer: the tags, today's chat lists (inbox.lists) and the people. */
export function useBulkSources(): PickSources {
  const { can } = usePermissions();
  const { people, me } = useContactsPeople();
  const tags = useQuery(crmTagsQuery(catalogCalls)).data?.items ?? [];
  const lists = useQuery({ ...chatListsQuery, enabled: can('inbox.lists') }).data ?? [];
  return { tags, lists, people, me, can };
}
