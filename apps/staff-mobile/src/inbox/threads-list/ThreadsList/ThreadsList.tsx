import { View } from 'react-native';
import { EmptyState, ErrorState, LazyList, ScreenHeader, t } from '@ab/mobile-kit';
import { SearchField } from '@/core/ui/form/SearchField';
import { InboxHeaderActions } from '@/inbox/threads-list/InboxHeaderActions';
import { FAB, NewChatSheet } from '@/inbox/threads-list/NewChatSheet';
import { ChatListChips } from '@/inbox/lists/components/ChatListChips';
import { threadsEmptyTitle } from '@/inbox/threads-list/chat-filter';
import { LeadChips } from '@/inbox/threads-list/LeadChips';
import type { ThreadsListProps } from './ThreadsList.types';
import { keyOf, useThreadsList } from './use-threads-list';

/** R-MOB-02, R-TCH-03: a teacher gets only her own threads and no filters; docs/22, docs/37. */
export function ThreadsList({ switcher, leading }: ThreadsListProps) {
  const s = useThreadsList();
  const { base, choice, setChoice, hits, admin } = s;
  const empty = s.loaded ? (
    <EmptyState title={threadsEmptyTitle(choice, s.search)} />
  ) : (
    <ErrorState onRetry={s.list.refresh} />
  );
  return (
    <View testID="chats-list" style={{ flex: 1, gap: 8 }}>
      <ScreenHeader
        title={t.nav.chats}
        size="h2"
        connecting
        subtitle={s.subtitle}
        leading={leading}
        trailing={admin ? <InboxHeaderActions base={base} /> : undefined}
      />
      {switcher}
      <SearchField compact onSearch={s.setSearch} label={t.inbox.searchPlaceholder} />
      <ChatListChips value={choice} onChange={setChoice} lists={admin}>
        {admin ? <LeadChips value={choice} onChange={setChoice} /> : null}
      </ChatListChips>
      <LazyList
        paged={s.rows}
        keyExtractor={keyOf}
        renderItem={s.renderItem}
        endSpace={admin ? FAB + 16 : 0}
        ListHeaderComponent={hits.header}
        ListFooterComponent={hits.footer}
        ListEmptyComponent={s.quiet ? null : empty}
      />
      {admin ? <NewChatSheet /> : null}
    </View>
  );
}
