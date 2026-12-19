import { crmInboxListQuery } from '@ab/client-core';
import type { CrmInboxPage } from '@ab/shared';
import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query';
import { crmCalls } from '@/features/messaging/inbox/threads/crm/crm-inbox-api';
import type { CrmRowsProps } from './CrmRows.types';

const isEmpty = (data: InfiniteData<CrmInboxPage>): boolean =>
  data.pages.every((p) => p.items.length === 0);

/** The tab's chats, one cursor page at a time; the browser draws only the rows in view. */
export function useCrmRows({ filter }: CrmRowsProps) {
  const list = useInfiniteQuery(crmInboxListQuery(crmCalls, filter));
  const pages = list.data?.pages ?? [];
  return {
    list,
    isEmpty,
    rows: pages.flatMap((p) => p.items),
    serverNow: pages.at(-1)?.server_now ?? null,
    hasMore: list.hasNextPage,
    loadingMore: list.isFetchingNextPage,
    more: () => void list.fetchNextPage(),
  };
}
