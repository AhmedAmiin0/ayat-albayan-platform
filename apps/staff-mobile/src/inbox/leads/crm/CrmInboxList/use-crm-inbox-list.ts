import {
  crmInboxListQuery,
  crmListFilter,
  crmListTabs,
  type ChannelChoice,
  type CrmListTab,
} from '@ab/client-core';
import { inboxTabSchema, type CrmInboxPage, type CrmInboxRow } from '@ab/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { usePagedQuery } from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { useThreadMode, threadLink } from '@/inbox/thread/hooks/thread-mode';
import { crmCalls } from '@/inbox/leads/crm/crm-api';
import { crmScope, useCrmPreview } from '@/inbox/leads/crm/crm-scope';
import { useCrmViewer } from '@/inbox/leads/crm/use-crm-viewer';
import { TAB_WORDS } from '@/inbox/leads/crm/crm-words';

const rowsOf = (page: CrmInboxPage) => page.items;
const keyOf = (row: CrmInboxRow) => row.conversation_id;

/** The tab picked while the view still shows it, else its first (today's list for none). */
const shownTab = (picked: CrmListTab | null, tabs: readonly CrmListTab[]): CrmListTab =>
  picked !== null && tabs.includes(picked) ? picked : (tabs[0] ?? 'today');

/** The tab, channel and person picked; a tab the view no longer shows falls back to the first. */
function useListPicks(tabs: readonly CrmListTab[]) {
  const [picked, setPicked] = useState<CrmListTab | null>(null);
  const [channel, setChannel] = useState<ChannelChoice>('all');
  const [assignee, setAssignee] = useState<string | undefined>(undefined);
  return {
    tab: shownTab(picked, tabs),
    channel,
    assignee,
    onTab: (next: CrmListTab) => {
      setAssignee(undefined);
      setPicked(next);
    },
    onChannel: setChannel,
    onPerson: (who: string | undefined) => {
      setAssignee(who);
      setPicked('all');
    },
    onReset: () => {
      setChannel('all');
      setAssignee(undefined);
    },
  };
}

/** The gated list's rows for the picked tab and filters, and how a row opens its chat. */
export function useCrmInboxList() {
  const viewer = useCrmViewer();
  const preview = useCrmPreview();
  const view = crmListTabs({ role: viewer.role ?? 'assistant', keys: viewer.keys, preview });
  const picks = useListPicks(view.tabs);
  const { tab, channel, assignee } = picks;
  const sqlTab = inboxTabSchema.safeParse(tab).data ?? 'mine';
  const filter = crmListFilter({ tab: sqlTab, channel, assignee, as: preview });
  const query = useInfiniteQuery({
    ...crmInboxListQuery(crmCalls, filter),
    enabled: tab !== 'today',
  });
  const base = useTreeBase();
  const mode = useThreadMode();
  // Opening a chat reads it on the server, so a preview opens nothing (read only).
  const open = (row: CrmInboxRow) => {
    if (preview) return;
    const serverNow = query.data?.pages[0]?.server_now ?? row.last_message_at;
    crmScope.getState().open({ thread: row.thread, id: row.conversation_id, serverNow });
    router.push(inTree(base, threadLink(row.thread, mode)));
  };
  return {
    today: tab === 'today',
    paged: usePagedQuery(query, rowsOf),
    keyOf,
    open,
    teacher: [viewer.role, preview].includes('teacher'),
    filters: {
      ...picks,
      tabs: view.tabs.map((value) => ({ value, label: TAB_WORDS[value] })),
      teamStrip: view.teamStrip,
      preview,
    },
  };
}
