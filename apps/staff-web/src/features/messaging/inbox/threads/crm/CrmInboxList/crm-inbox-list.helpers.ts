import type { ChipOption } from '@ab/web-kit';
import type { CrmInboxListFilter } from '@ab/client-core';
import type { CrmInboxPreviewRole, InboxTab } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { ChannelChoice, CrmListTab } from '@/features/messaging/inbox/threads/crm/crm.schemas';
import type { CrmViewer } from '@/features/messaging/inbox/threads/crm/crm-inbox.types';

const C = t.crm.inbox.channel;

export const PAGE_SIZE = 50;

/** Only WhatsApp is connected in this phase; the other channels show locked. */
export const CHANNEL_OPTIONS: ChipOption<ChannelChoice>[] = [
  { value: 'all', label: C.all },
  { value: 'whatsapp', label: C.whatsapp },
  { value: 'instagram', label: C.instagram, disabled: true, detail: C.offline },
  { value: 'messenger', label: C.messenger, disabled: true, detail: C.offline },
];

interface FilterParts {
  tab: InboxTab;
  channel: ChannelChoice;
  assignee: string | undefined;
  as: CrmInboxPreviewRole | undefined;
}

/** The list query: only the filters in use, so each view keeps one cache key. */
export const listFilter = ({ tab, channel, assignee, as }: FilterParts): CrmInboxListFilter => ({
  tab,
  limit: PAGE_SIZE,
  ...(channel === 'all' ? {} : { channel }),
  ...(assignee === undefined ? {} : { assignee }),
  ...(as === undefined ? {} : { as }),
});

/** The tab picked while the view still shows it, else the view's first. */
export const shownTab = (tabs: readonly CrmListTab[], picked: CrmListTab | null): CrmListTab =>
  picked !== null && tabs.includes(picked) ? picked : (tabs[0] ?? 'today');

/** Who may switch their availability: people who claim or assign chats. */
export const takesChats = (viewer: CrmViewer): boolean =>
  viewer.can('inbox.claim') || viewer.can('inbox.assign');
