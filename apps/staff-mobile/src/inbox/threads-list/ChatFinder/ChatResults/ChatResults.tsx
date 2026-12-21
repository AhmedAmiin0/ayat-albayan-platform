import { EmptyState, LazyList, t } from '@ab/mobile-kit';
import { FAB } from '@/inbox/threads-list/NewChatSheet';
import type { ChatResultsProps } from './ChatResults.types';
import { useChatResults } from './use-chat-results';

export function ChatResults({ words }: ChatResultsProps) {
  const { paged, keyOf, renderItem, header, footer, found } = useChatResults(words);
  return (
    <LazyList
      paged={paged}
      keyExtractor={keyOf}
      renderItem={renderItem}
      endSpace={FAB + 16}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={found ? null : <EmptyState title={t.inbox.chatSearch.empty} />}
    />
  );
}
