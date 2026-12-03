import { useQuery } from '@tanstack/react-query';
import { useThreads } from '@/features/messaging/inbox/api/list-ticks';
import { useInboxLive } from '@/features/messaging/inbox/api/live';
import { activeList } from '@/features/messaging/inbox/lists/lib/active-list';
import { chatListsQuery } from '@/features/messaging/inbox/lists/lib/api';
import { useListsAccess } from '@/features/messaging/inbox/lists/lib/use-lists-access';
import { parseInboxSearch } from '@/features/messaging/inbox/shared/search';
import type { ChatAnchor } from '@/features/messaging/inbox/shared/chat-anchor';
import { useCallsEnabled } from '@/features/messaging/calls';
import type { InboxPageProps } from './InboxPage.types';

export function useInboxPage({ search, onSearch }: InboxPageProps) {
  // Lists need inbox.lists outside teacher mode; an unknown list shows all (docs/22).
  const lists = useListsAccess();
  const all = useQuery({ ...chatListsQuery, enabled: lists });
  // Lists that failed to load fall back to all chats.
  const list = lists ? activeList(search.list, all.isError ? [] : all.data) : undefined;
  const shown = parseInboxSearch({ ...search, list });
  // A realtime connect or drop re-reads the poll interval (docs/12 §15).
  useInboxLive();
  const threads = useThreads(shown);
  // The calls log (docs/28) replaces the chats only while calls are on.
  const callsLog = useCallsEnabled() && !!shown.calls;
  const { phone, msg, ...listSearch } = shown;
  const filter = (patch: Record<string, unknown>) =>
    onSearch(parseInboxSearch({ ...shown, ...patch, page: 1 }));
  const anchor: ChatAnchor = {
    msg,
    anchor: (id) => onSearch({ ...listSearch, phone, msg: id }, { replace: true }),
    open: (to) => onSearch({ ...listSearch, ...to }),
  };
  return { lists, list, shown, threads, callsLog, phone, listSearch, filter, anchor };
}
