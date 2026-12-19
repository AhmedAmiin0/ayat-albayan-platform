import type { ChannelChoice, CrmListTab } from '@ab/client-core';
import type { ChipOption } from '@ab/web-kit';
import { t } from '@ab/web-kit';
import type { CrmViewer } from '@/features/messaging/inbox/threads/crm/crm-inbox.types';

const C = t.crm.inbox.channel;

/** Only WhatsApp is connected in this phase; the other channels show locked. */
export const CHANNEL_OPTIONS: ChipOption<ChannelChoice>[] = [
  { value: 'all', label: C.all },
  { value: 'whatsapp', label: C.whatsapp },
  { value: 'instagram', label: C.instagram, disabled: true, detail: C.offline },
  { value: 'messenger', label: C.messenger, disabled: true, detail: C.offline },
];

/** The tab picked while the view still shows it, else the view's first. */
export const shownTab = (tabs: readonly CrmListTab[], picked: CrmListTab | null): CrmListTab =>
  picked !== null && tabs.includes(picked) ? picked : (tabs[0] ?? 'today');

/** Who may switch their availability: people who claim or assign chats. */
export const takesChats = (viewer: CrmViewer): boolean =>
  viewer.can('inbox.claim') || viewer.can('inbox.assign');
