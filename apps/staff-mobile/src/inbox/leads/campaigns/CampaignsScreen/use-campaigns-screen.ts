import { crmBroadcastsListQuery } from '@ab/client-core';
import type { BroadcastList } from '@ab/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { usePagedQuery } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { campaignCalls } from '@/inbox/leads/campaigns/campaigns-api';
import { useCampaignsAccess } from '@/inbox/leads/campaigns/use-campaigns-access';

const rowsOf = (page: BroadcastList) => page.items;

/** The list: one infinite keyset read; creating stays on the web (the audience step). */
export function useCampaignsScreen() {
  const access = useCampaignsAccess();
  const options = crmBroadcastsListQuery(campaignCalls, {});
  const query = useInfiniteQuery({ ...options, enabled: access.read });
  return {
    read: access.read,
    query,
    empty: query.isSuccess,
    retry: () => void query.refetch(),
    paged: usePagedQuery(query, rowsOf),
    back: () => backWithin('/more'),
    open: (id: string) => router.push(`/more/campaigns/${id}`),
  };
}
