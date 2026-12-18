import { inboxTabSchema } from '@ab/shared';
import { useState } from 'react';
import type { TabOption } from '@ab/web-kit';
import { useCrmScope } from '@/features/messaging/inbox/threads/crm/crm-inbox-context';
import type { ChannelChoice, CrmListTab } from '@/features/messaging/inbox/threads/crm/crm.schemas';
import { listTabs, TAB_WORDS } from '@/features/messaging/inbox/threads/crm/crm-tabs';
import { useCrmViewer } from '@/features/messaging/inbox/threads/crm/use-crm-viewer';
import { CHANNEL_OPTIONS, listFilter, shownTab, takesChats } from './crm-inbox-list.helpers';

/** The tab, channel and person picked; a tab the view no longer shows falls back to the first. */
export function useCrmInboxList() {
  const viewer = useCrmViewer();
  const { preview } = useCrmScope();
  const view = listTabs(viewer, preview);
  const [picked, setTab] = useState<CrmListTab | null>(null);
  const [channel, setChannel] = useState<ChannelChoice>('all');
  const [assignee, setAssignee] = useState<string | undefined>(undefined);
  const tab = shownTab(view.tabs, picked);
  const sqlTab = inboxTabSchema.safeParse(tab).data;
  const tabs: TabOption<CrmListTab>[] = view.tabs.map((value) => ({
    value,
    label: TAB_WORDS[value],
  }));
  const pickPerson = (who: string | null) => {
    setAssignee(who ?? undefined);
    setTab('all');
  };
  const pickTab = (next: CrmListTab) => {
    setAssignee(undefined);
    setTab(next);
  };
  return {
    tabs,
    tab,
    setTab: pickTab,
    pickUnassigned: () => pickTab('unassigned'),
    channels: CHANNEL_OPTIONS,
    channel,
    setChannel,
    teamStrip: view.teamStrip,
    assignee,
    pickPerson,
    filter: sqlTab ? listFilter({ tab: sqlTab, channel, assignee, as: preview }) : null,
    canPreview: viewer.can('inbox.preview_as'),
    canAvailability: preview === undefined && takesChats(viewer),
  };
}
