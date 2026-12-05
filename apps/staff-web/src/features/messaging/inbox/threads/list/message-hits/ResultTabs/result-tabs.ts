import { t, type TabOption } from '@ab/web-kit';
import type { InboxResultTab } from '@/features/messaging/inbox/shared/result-tab.schemas';

export const RESULT_TABS_ID = 'inbox-results';

/** «المحادثات (n)» counts the matching chats once known; message hits have no total (docs/37). */
export function resultTabOptions(total: number | undefined): TabOption<InboxResultTab>[] {
  const count = total === undefined ? {} : { count: total };
  return [
    { value: 'chats', label: t.inbox.messageSearch.chats, ...count },
    { value: 'messages', label: t.inbox.messageSearch.inMessages },
  ];
}
