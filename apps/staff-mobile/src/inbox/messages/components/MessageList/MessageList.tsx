import { type CallView, senderLine } from '@ab/shared';
import { chatDayKey } from '@ab/time';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { t, useTheme, EmptyState, FloatingDay, useNow } from '@ab/mobile-kit';
import { useStableHandler } from '@/core/lib/stable-handler';
import { logRows, type LogRow } from '@/inbox/thread/calls/entries/log-rows';
import { useCallBack } from '@/inbox/thread/calls/entries/use-thread-calls';
import { useLogExtras } from '@/inbox/messages/hooks/log-extras';
import { messageGap } from '@/inbox/messages/hooks/list-gap';
import { SeenRowsContext, useSeenRows } from '@/inbox/messages/hooks/seen-rows';
import { deviceTimeZone } from '@/inbox/messages/hooks/message-text';
import { MessageRow } from '@/inbox/messages/list/MessageRow';
import { rowCorrections } from '@/inbox/messages/components/correction/correction-context';
import { dayLabel, hasDayChip } from '@/inbox/messages/days/day-label';
import { CellFrames } from '@/inbox/messages/days/DayCell';
import { useTopDay } from '@/inbox/messages/days/use-top-day';
import { threadMessages } from '@/inbox/thread/hooks/thread-cache';
import { useJump } from '@/inbox/thread/hooks/use-jump';
import type { useThread } from '@/inbox/thread/hooks/use-thread';
import { useSearchJump } from '@/inbox/thread/search';
import { BackToNewest, useAnchorJump, useThreadLog } from '@/inbox/thread/anchor';

type ThreadQuery = ReturnType<typeof useThread>;

/** How close to the newest message (pt) still follows a new one in. */
export const AT_NEWEST = 48;
/** How far from the top (in visible lengths) the next older page starts loading. */
export const OLDER_THRESHOLD = 0.4;

/**
 * Reaching the top loads the next older page by itself, as WhatsApp: one at a time (the list can
 * report the end twice before isFetchingNextPage turns true), only while there is one.
 */
function useOlder(query: ThreadQuery) {
  const asking = useRef(false);
  return () => {
    if (!query.hasNextPage || query.isFetchingNextPage || asking.current) return;
    asking.current = true;
    void Promise.resolve(query.fetchNextPage({ cancelRefetch: false })).finally(() => (asking.current = false));
  };
}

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
export function MessageList({ phone, query: live }: { phone: string; query: ThreadQuery }) {
  const { color } = useTheme();
  // `?msg=` (a search hit): the live chat, or the window around the hit (docs/37).
  const { query, anchored, target, to } = useThreadLog(phone, live);
  const list = useRef<FlatList<LogRow>>(null);
  // Her own pull only: a refetch (open, send, push) never spins over the newest bubble.
  const [pulling, setPulling] = useState(false);
  // Calls (docs/28 §5) and notes merged by time; one array per change keeps the floating day.
  const { calls, notes } = useLogExtras(phone);
  const callBack = useCallBack({ phone, thread: query.data?.pages[0]?.thread ?? null });
  const more = query.hasNextPage;
  const rows = useMemo(() => logRows(threadMessages(query.data), { calls, notes, hasMore: more, to }), [query.data, calls, notes, more, to]);
  const corrections = rowCorrections(rows);
  const newest = rows[0]?.message;
  const ours = newest?.direction === 'outbound' && !senderLine(newest) ? newest.id : undefined;
  useEffect(() => {
    if (ours) list.current?.scrollToOffset({ offset: 0, animated: true });
  }, [ours]);
  // A tap on a quote scrolls to the original, loading older pages if needed.
  const { lit, jump, cancel, onScrollToIndexFailed } = useJump(list, rows, query);
  const onJump = useStableHandler(jump);
  useSearchJump(list, { jump, cancel, rows });
  useAnchorJump(list, { jump, target, anchored });
  const callBackNow = useStableHandler((call: CallView) => callBack?.(call));
  const onCallBack = callBack ? callBackNow : undefined;
  // Rows get primitives and the cached message objects: memo MessageRow redraws only what changed.
  // The oldest loaded row gets its chip only once no older page can continue its day.
  const renderItem = useCallback(
    ({ item, index }: { item: LogRow; index: number }) => (
      <MessageRow
        id={item.id}
        message={item.message}
        call={item.call}
        note={item.note}
        gap={messageGap(rows[index + 1], item)}
        day={hasDayChip(rows, index, more) ? dayLabel(item.created_at) : null}
        phone={phone}
        onJump={onJump}
        highlight={lit === item.id}
        onCallBack={onCallBack}
        correctedBy={corrections.get(item.id)}
      />
    ),
    [rows, more, phone, onJump, lit, onCallBack, corrections],
  );
  const onEndReached = useOlder(query);
  // Today's key redraws the day chips at midnight even without a new message.
  const today = chatDayKey(useNow(), deviceTimeZone());
  const top = useTopDay(rows, query.hasNextPage);
  // The rows seen on screen: a PDF asks its page 1 only then, never a burst.
  const seen = useSeenRows<LogRow>(top.list.onViewableItemsChanged);
  return (
    <SeenRowsContext value={seen.rows}>
      <CellFrames.Provider value={top.frame}>
        <View style={{ flex: 1 }}>
          <FlatList
            ref={list}
            testID="message-list"
            inverted
            strictMode // a stable cell renderer: a floating-day redraw skips the cells
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingVertical: 4 }}
            data={rows}
            keyExtractor={(m) => m.id}
            extraData={`${lit ?? ''}|${today}`}
            onScrollToIndexFailed={onScrollToIndexFailed}
            renderItem={renderItem}
            maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: AT_NEWEST }}
            onEndReached={onEndReached}
            onEndReachedThreshold={OLDER_THRESHOLD}
            {...top.list}
            onViewableItemsChanged={seen.onViewableItemsChanged}
            refreshing={pulling}
            onRefresh={() => {
              setPulling(true);
              void query.refetch().finally(() => setPulling(false));
            }}
            ListFooterComponent={
              query.isFetchingNextPage ? (
                <ActivityIndicator testID="older-loading" accessibilityLabel={t.common.loading} color={color.ink2} style={{ padding: 12 }} />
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
          <FloatingDay label={top.label} opacity={top.opacity} onChip={top.onChip} />
          <BackToNewest shown={anchored} />
        </View>
      </CellFrames.Provider>
    </SeenRowsContext>
  );
}
