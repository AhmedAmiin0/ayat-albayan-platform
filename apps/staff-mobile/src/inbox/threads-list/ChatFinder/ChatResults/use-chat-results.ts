import type { Paged } from '@ab/mobile-kit';
import type { ThreadView } from '@ab/shared';
import { useToday } from '@/core/lib/time/use-today';
import { useTreeBase } from '@/core/nav/tree-base';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { useSearchSections } from '@/inbox/threads-list/message-hits';
import { FAB } from '@/inbox/threads-list/NewChatSheet';
import { useThreadRow } from '@/inbox/threads-list/ThreadRow';
import { useThreadList } from '@/inbox/threads-list/use-thread-list';

const keyOf = (th: ThreadView) => th.phone_e164;

/** Every chat that matches (GET /threads), then the messages that hold the words (docs/37). */
export function useChatResults(words: string) {
  const mode = useThreadMode();
  const base = useTreeBase();
  const today = useToday();
  const list = useThreadList({ search: words, unread: false, live: true });
  const { items, loadMore, refresh, pulling } = list;
  const chats = items.length;
  const sections = useSearchSections({ q: words, mode, base, now: today, chats });
  const paged: Paged<ThreadView> = {
    items,
    loadMore,
    refresh,
    pulling,
    loading: list.isPending,
    failed: list.isError && chats === 0,
  };
  return {
    ...sections,
    paged,
    keyOf,
    renderItem: useThreadRow(mode, base, today),
    endSpace: mode.kind === 'admin' ? FAB + 16 : 0,
  };
}
