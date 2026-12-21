import { View } from 'react-native';
import { EmptyState, LazyList, ScreenHeader, space, t } from '@ab/mobile-kit';
import { ChatFinder } from '@/inbox/threads-list/ChatFinder';
import { CompactToggle } from '@/inbox/threads-list/density';
import { FAB } from '@/inbox/threads-list/NewChatSheet';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList';
import type { CrmInboxListProps } from './CrmInboxList.types';
import { CrmFilters } from './CrmFilters';
import { CrmRow } from './CrmRow';
import { useCrmInboxList } from './use-crm-inbox-list';

/** docs/77-crm-inbox-plan Task 7, InboxPhoneList board: the gated list, its tabs and filters. */
export function CrmInboxList({ switcher, leading }: CrmInboxListProps) {
  const list = useCrmInboxList();
  if (list.today) {
    return (
      <ThreadsList
        leading={leading}
        switcher={
          <>
            {switcher}
            <CrmFilters {...list.filters} />
          </>
        }
      />
    );
  }
  return (
    <View testID="crm-inbox" style={{ flex: 1, gap: space[2] }}>
      <ScreenHeader title={t.nav.chats} size="h2" leading={leading} trailing={<CompactToggle />} />
      {switcher}
      <ChatFinder off={list.filters.preview !== undefined}>
        <CrmFilters {...list.filters} />
        <LazyList
          paged={list.paged}
          keyExtractor={list.keyOf}
          renderItem={({ item }) => <CrmRow row={item} teacher={list.teacher} onOpen={list.open} />}
          endSpace={list.teacher ? 0 : FAB + 16}
          ListEmptyComponent={<EmptyState title={t.crm.inbox.empty} />}
        />
      </ChatFinder>
    </View>
  );
}
