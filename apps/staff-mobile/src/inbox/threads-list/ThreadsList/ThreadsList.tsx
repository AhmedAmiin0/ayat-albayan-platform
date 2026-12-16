import type { ThreadView } from '@ab/shared';
import { useState } from 'react';
import { View } from 'react-native';
import { EmptyState, ErrorState, LazyList, ScreenHeader, t } from '@ab/mobile-kit';
import { useTreeBase } from '@/core/nav/tree-base';
import { SearchField } from '@/core/ui/form/SearchField';
import { clockAt } from '@/inbox/shared/format';
import { InboxHeaderActions } from '@/inbox/threads-list/InboxHeaderActions';
import { FAB, NewChatSheet } from '@/inbox/threads-list/NewChatSheet';
import { type ChatChoice, ChatListChips } from '@/inbox/lists/components/ChatListChips';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { choiceQuery, threadsEmptyTitle } from '@/inbox/threads-list/chat-filter';
import { LeadChips } from '@/inbox/threads-list/LeadChips';
import { useThreadRow } from '@/inbox/threads-list/ThreadRow';
import { useSearchSections } from '@/inbox/threads-list/message-hits';
import { useChoiceRows, useThreadList } from '@/inbox/threads-list/use-thread-list';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { useToday } from '@/core/lib/time/use-today';
import type { ThreadsListProps } from './ThreadsList.types';

/** R-MOB-02, R-TCH-03: a teacher gets only her own threads and no filters; docs/22, docs/37. */
const keyOf = (th: ThreadView) => th.phone_e164;

/** The API searches a teacher's chats by name and text only: she never has the number. */
const searchLabel = (admin: boolean): string =>
  admin ? t.inbox.searchPlaceholder : t.inbox.searchPlaceholderTeacher;

/** «Last updated» once a refresh failed over a list already shown. */
const staleLine = (stale: boolean, at: string): string | undefined =>
  stale ? t.mobile.lastUpdated.replace('{time}', at) : undefined;

export function ThreadsList({ switcher, leading }: ThreadsListProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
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
  const subtitle = staleLine(list.isError && loaded, clockAt(list.dataUpdatedAt, cycle, tz));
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
        trailing={admin ? <InboxHeaderActions base={base} /> : undefined}
      />
      {switcher}
      <SearchField compact onSearch={setSearch} label={searchLabel(admin)} />
      <ChatListChips value={choice} onChange={setChoice} lists={admin}>
        {admin ? <LeadChips value={choice} onChange={setChoice} /> : null}
      </ChatListChips>
      <LazyList
        paged={rows}
        keyExtractor={keyOf}
        renderItem={renderItem}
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
