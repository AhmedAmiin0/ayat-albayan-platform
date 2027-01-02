import { FlatList, View } from 'react-native';
import { FloatingDay } from '../../../chat-ui/days/FloatingDay';
import { t } from '../../../lib/i18n/i18n';
import { EmptyState } from '../../../ui/feedback/EmptyState';
import { CellFrames, ChannelCell } from '../ChannelCell';
import { ChannelRowItem } from '../ChannelRowItem';
import { NewestButton } from '../NewestButton';
import { OlderButton } from '../OlderButton';
import type { ChannelListProps } from './ChannelList.types';
import { GUTTER } from './channel-list.helpers';
import { useChannelList } from './use-channel-list';

/** Inverted to open on the newest; `now` ticks per minute, closing the 15-minute edit window. */
export function ChannelList({ refs, query, mode, actions, heldId, cards }: ChannelListProps) {
  const { rows, clock, listRef, lit, jump, answered, ...list } = useChannelList({
    refs,
    query,
    mode,
  });
  const { floating, newest } = list;
  if (rows.length === 0) {
    return (
      <View style={{ flex: 1 }}>
        <EmptyState title={t.studentChannel.empty} />
      </View>
    );
  }
  return (
    <View style={{ flex: 1, marginHorizontal: -GUTTER }}>
      <CellFrames value={floating.frame}>
        <FlatList
          ref={listRef}
          testID="channel-list"
          inverted
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingVertical: 4, paddingHorizontal: GUTTER }}
          data={rows}
          keyExtractor={(row) => row.message.id}
          CellRendererComponent={ChannelCell}
          renderItem={({ item }) => (
            <ChannelRowItem
              row={item}
              audience={refs.audience}
              mode={mode}
              clock={clock}
              lit={lit === item.message.id || heldId === item.message.id}
              actions={{ ...actions, onJump: jump }}
              cards={{ actions: cards, answered }}
            />
          )}
          ListFooterComponent={<OlderButton query={query} />}
          onViewableItemsChanged={floating.onViewable}
          onScrollToIndexFailed={list.onScrollToIndexFailed}
          {...list.scroll}
        />
      </CellFrames>
      <FloatingDay label={floating.label} opacity={floating.opacity} onChip={floating.onChip} />
      <NewestButton shown={newest.arrived} onPress={newest.go} />
    </View>
  );
}
