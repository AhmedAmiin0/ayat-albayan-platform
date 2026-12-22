import type { ThreadView } from '@ab/shared';
import { useState } from 'react';
import { View } from 'react-native';
import { EmptyState, ErrorState, LazyList, ScreenHeader, t } from '@ab/mobile-kit';
import { useTreeBase } from '@/core/nav/tree-base';
import { SearchField } from '@/core/ui/form/SearchField';
import { InboxHeaderActions } from '@/inbox/threads-list/InboxHeaderActions';
import { FAB, NewChatSheet } from '@/inbox/threads-list/NewChatSheet';
import { type ChatChoice, ChatListChips } from '@/inbox/lists/components/ChatListChips';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { choiceQuery, searchLabel, threadsEmptyTitle } from '@/inbox/threads-list/chat-filter';
import { LeadChips } from '@/inbox/threads-list/LeadChips';
import { useThreadRow } from '@/inbox/threads-list/ThreadRow';
import { useSearchSections } from '@/inbox/threads-list/message-hits';
import { useChoiceRows, useThreadList } from '@/inbox/threads-list/use-thread-list';
import { useToday } from '@/core/lib/time/use-today';
import type { ThreadsListProps } from './ThreadsList.types';
import { useStaleLine } from './use-stale-line';

/** R-MOB-02, R-TCH-03: a teacher gets only her own threads and no filters; docs/22, docs/37. */
const keyOf = (th: ThreadView) => th.phone_e164;

export function ThreadsList({ switcher, filters, leading }: ThreadsListProps) {
  const mode = useThreadMode();
  const base = useTreeBase();
  const [search, setSearch] = useState('');
  const [choice, setChoice] = useState<ChatChoice>('all');
  const list = useThreadList({ search, ...choiceQuery(choice), live: true });
  const { rows, seeking } = useChoiceRows(list, choice === 'waiting');
  const today = useToday();
  const hits = useSearchSections({ q: search, mode, base, now: today, chats: rows.items.length });
  const quiet = list.isPending || seeking || hits.found;
  const loaded = list.data !== undefined;
  const subtitle = useStaleLine(list.isError && loaded, list.dataUpdatedAt);
  const admin = mode.kind === 'admin';
  // One clock for the whole list (not a timer per row), new only at midnight.
  const renderItem = useThreadRow(mode, base, today);
  return (
    <View testID="chats-list" style={{ flex: 1, gap: 8 }}>
      <ScreenHeader
        title={t.nav.chats}
        size="h2"
        connecting
        subtitle={subtitle}
        leading={leading}
        trailing={<InboxHeaderActions base={base} admin={admin} />}
      />
      {switcher}
      <SearchField compact onSearch={setSearch} label={searchLabel(admin)} />
      {filters}
      <ChatListChips value={choice} onChange={setChoice} lists={admin}>
        {admin ? <LeadChips value={choice} onChange={setChoice} /> : null}
      </ChatListChips>
      <LazyList
        paged={rows}
        keyExtractor={keyOf}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        endSpace={admin ? FAB + 16 : 0}
        ListHeaderComponent={hits.header}
        ListFooterComponent={hits.footer}
        ListEmptyComponent={
          quiet ? null : loaded ? (
            <EmptyState title={threadsEmptyTitle(choice, search)} />
          ) : (
            <ErrorState onRetry={list.refresh} />
          )
        }
      />
      {admin ? <NewChatSheet /> : null}
    </View>
  );
}
