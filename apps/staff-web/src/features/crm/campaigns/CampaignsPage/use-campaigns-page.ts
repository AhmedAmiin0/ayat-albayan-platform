import { crmBroadcastsListQuery } from '@ab/client-core';
import type { BroadcastList } from '@ab/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { t, usePermissions } from '@ab/web-kit';
import {
  campaignCalls,
  campaignWrites,
  useCampaignsOn,
  useCampaignWrite,
} from '@/features/crm/campaigns/api';
import type { CampaignsTab } from './CampaignsPage.types';

const TABS: readonly CampaignsTab[] = ['all', 'draft', 'running', 'done'];

const filterOf = (tab: CampaignsTab) => (tab === 'all' ? {} : { state: tab });

/** The today line (rows of cap, room left), once the first page has answered. */
function todayLine(today: BroadcastList['today'] | undefined): string | null {
  if (!today) return null;
  return t.crm.campaigns.today
    .replace('{rows}', String(today.rows))
    .replace('{cap}', String(today.cap))
    .replace('{room}', String(today.room));
}

/** The list: its tab, its pages, the today line and a new draft. */
export function useCampaignsPage() {
  const { can } = usePermissions();
  const readable = useCampaignsOn() && can('broadcast.send');
  const [tab, setTab] = useState<CampaignsTab>('all');
  const filter = filterOf(tab);
  const list = useInfiniteQuery({
    ...crmBroadcastsListQuery(campaignCalls, filter),
    enabled: readable,
  });
  const navigate = useNavigate();
  const create = useCampaignWrite(campaignWrites.create);
  const pages = list.data?.pages ?? [];
  return {
    readable,
    tab,
    setTab,
    tabs: TABS.map((value) => ({ value, label: t.crm.campaigns.tabs[value] })),
    list,
    rows: pages.flatMap((p) => p.items),
    isEmpty: (d: { pages: BroadcastList[] }) => d.pages.every((p) => p.items.length === 0),
    todayLine: todayLine(pages[0]?.today),
    creating: create.isPending,
    create: () =>
      create.mutate(
        {},
        { onSuccess: ({ id }) => void navigate({ to: '/admin/campaigns/$id', params: { id } }) },
      ),
    open: (id: string) => void navigate({ to: '/admin/campaigns/$id', params: { id } }),
  };
}
