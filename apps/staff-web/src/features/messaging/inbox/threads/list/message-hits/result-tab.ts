import { searchesMessages } from '@ab/shared';
import type { InboxResultTab } from '@/features/messaging/inbox/shared/result-tab.schemas';

interface ResultTabInput {
  q?: string | undefined;
  tab?: InboxResultTab | undefined;
}

/**
 * The open search tab, none while the box cannot search message text. With no chat the message
 * hits open first, so a search never lands on an empty chats tab (docs/37 NEW 1).
 */
export function resultTab(search: ResultTabInput, chats: boolean): InboxResultTab | undefined {
  if (!searchesMessages(search.q ?? '')) return undefined;
  return search.tab ?? (chats ? 'chats' : 'messages');
}
