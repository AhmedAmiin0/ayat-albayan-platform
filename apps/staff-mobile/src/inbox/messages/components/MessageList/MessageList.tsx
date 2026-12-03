import { ActivityIndicator, FlatList, View } from 'react-native';
import { t, useTheme, EmptyState, FloatingDay } from '@ab/mobile-kit';
import { SeenRowsContext } from '@/inbox/messages/hooks/seen-rows';
import { CellFrames } from '@/inbox/messages/days/cell-frames';
import { BackToNewest } from '@/inbox/thread/anchor';
import type { MessageListProps } from './MessageList.types';
import { useMessageList } from './use-message-list';

/** How close to the newest message (pt) still follows a new one in. */
export const AT_NEWEST = 48;
/** How far from the top (in visible lengths) the next older page starts loading. */
export const OLDER_THRESHOLD = 0.4;
const KEEP_NEWEST = { minIndexForVisible: 0, autoscrollToTopThreshold: AT_NEWEST };

/**
 * Inverted, newest first: offset 0 is exactly the newest message, so a chat opens on it and keeps
 * it in sight when the keyboard shrinks the list, with no guessed scroll. Older pages load at the
 * top (the footer of an inverted list, a spinner meanwhile); they grow the content away from offset
 * 0, so the bubbles on screen stay put. A day chip opens each day; while scrolling, the topmost day
 * floats on top. A new message follows in only near the newest; one she sends always: her
 * optimistic row, the only outbound row with no sender line (a job's or a colleague's has one).
 * ponytail: a file goes up with no optimistic row, so it follows in only near the newest; key the
 * send mutations and read useMutationState if it must always follow.
 */
export function MessageList({ phone, query }: MessageListProps) {
  const { color } = useTheme();
  const m = useMessageList(phone, query);
  return (
    <SeenRowsContext value={m.seen.rows}>
      <CellFrames value={m.top.frame}>
        <View style={{ flex: 1 }}>
          <FlatList
            ref={m.list}
            testID="message-list"
            inverted
            strictMode // a stable cell renderer: a floating-day redraw skips the cells
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingVertical: 4 }}
            data={m.rows}
            keyExtractor={(row) => row.id}
            extraData={m.extraData}
            onScrollToIndexFailed={m.onScrollToIndexFailed}
            renderItem={m.renderItem}
            maintainVisibleContentPosition={KEEP_NEWEST}
            onEndReached={m.onEndReached}
            onEndReachedThreshold={OLDER_THRESHOLD}
            {...m.top.list}
            onViewableItemsChanged={m.seen.onViewableItemsChanged}
            refreshing={m.pulling}
            onRefresh={m.onRefresh}
            ListFooterComponent={
              m.loadingOlder ? (
                <ActivityIndicator
                  testID="older-loading"
                  accessibilityLabel={t.common.loading}
                  color={color.ink2}
                  style={{ padding: 12 }}
                />
              ) : null
            }
            // The list clones its empty cell to flip it upright; EmptyState drops that style, a
            // View keeps it.
            ListEmptyComponent={
              <View testID="message-empty">
                <EmptyState title={t.inbox.empty} />
              </View>
            }
          />
          <FloatingDay label={m.top.label} opacity={m.top.opacity} onChip={m.top.onChip} />
          <BackToNewest shown={m.anchored} />
        </View>
      </CellFrames>
    </SeenRowsContext>
  );
}
