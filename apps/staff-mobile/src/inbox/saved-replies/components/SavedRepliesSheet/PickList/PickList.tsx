import { FlatList, View } from 'react-native';
import { t } from '@ab/mobile-kit';
import { SearchField } from '@/core/ui/form/SearchField';
import { QuickReplyRow } from '@/inbox/saved-replies/quick-list/QuickReplyRow';
import { ScopeTabs } from '@/inbox/saved-replies/quick-list/ScopeTabs';
import { ListEmpty } from '@/inbox/saved-replies/components/SavedRepliesSheet/ListEmpty';
import type { PickListProps } from './PickList.types';

export function PickList({ query, onSearch, tab, onTab, shown, onPick, empty }: PickListProps) {
  return (
    <View style={{ flex: 1, gap: 8, paddingTop: 4 }}>
      <View style={{ gap: 8, paddingHorizontal: 16 }}>
        <SearchField label={t.savedReplies.search} onSearch={onSearch} delayMs={150} />
        <ScopeTabs value={tab} onChange={onTab} />
      </View>
      <FlatList
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        data={shown}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => (
          <QuickReplyRow reply={item} query={query} onPress={() => onPick(item)} />
        )}
        ListEmptyComponent={<ListEmpty {...empty} />}
      />
    </View>
  );
}
