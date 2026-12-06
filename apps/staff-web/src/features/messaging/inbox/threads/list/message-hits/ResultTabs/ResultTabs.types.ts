import type { ReactNode } from 'react';
import type { InboxResultTab } from '@/features/messaging/inbox/shared/result-tab.schemas';
import type { MessageHitsState } from '@/features/messaging/inbox/threads/list/message-hits/use-message-hits';

export interface ResultTabsProps {
  hits: MessageHitsState;
  tab: InboxResultTab;
  /** Matching chats; left off while the list is a placeholder. */
  total: number | undefined;
  onTab: (tab: InboxResultTab) => void;
  /** The chats tab: the chat rows or their empty state. */
  chats: ReactNode;
  /** The message the open chat shows (URL `msg`). */
  active: string | undefined;
}
