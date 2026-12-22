import { EmptyState, LazyList, t } from '@ab/mobile-kit';
import type { ChatResultsProps } from './ChatResults.types';
import { useChatResults } from './use-chat-results';

export function ChatResults({ words }: ChatResultsProps) {
  const { paged, keyOf, renderItem, endSpace, header, footer, none } = useChatResults(words);
  return (
    <LazyList
      paged={paged}
      keyExtractor={keyOf}
      renderItem={renderItem}
      endSpace={endSpace}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={none ? <EmptyState title={t.inbox.chatSearch.empty} /> : null}
    />
  );
}
