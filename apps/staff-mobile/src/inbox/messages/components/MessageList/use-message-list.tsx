import { type CallView, senderLine } from '@ab/shared';
import { chatDayKey } from '@ab/time';
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { FlatList } from 'react-native';
import { useNow } from '@ab/mobile-kit';
import { useStableHandler } from '@/core/lib/stable-handler';
import { logRows, type LogRow } from '@/inbox/thread/calls/entries/log-rows';
import { useCallBack, useThreadCalls } from '@/inbox/thread/calls/entries/use-thread-calls';
import { messageGap } from '@/inbox/messages/hooks/list-gap';
import { useSeenRows } from '@/inbox/messages/hooks/seen-rows';
import { deviceTimeZone } from '@/inbox/messages/hooks/message-text';
import { MessageRow } from '@/inbox/messages/list/MessageRow';
import { rowCorrections } from '@/inbox/messages/components/correction/correction-context';
import { dayLabel, hasDayChip } from '@/inbox/messages/days/day-label';
import { useTopDay } from '@/inbox/messages/days/use-top-day';
import { threadMessages } from '@/inbox/thread/hooks/thread-cache';
import { useJump } from '@/inbox/thread/hooks/use-jump';
import { useSearchJump } from '@/inbox/thread/search';
import { useAnchorJump, useThreadLog } from '@/inbox/thread/anchor';
import type { ThreadQuery } from './MessageList.types';

type ListRef = RefObject<FlatList<LogRow> | null>;

/**
 * Reaching the top loads the next older page by itself, as WhatsApp: one at a time (the list can
 * report the end twice before isFetchingNextPage turns true), only while there is one.
 */
function useOlder(query: ThreadQuery) {
  const asking = useRef(false);
  return () => {
    if (!query.hasNextPage || query.isFetchingNextPage || asking.current) return;
    asking.current = true;
    void Promise.resolve(query.fetchNextPage({ cancelRefetch: false })).finally(
      () => (asking.current = false),
    );
  };
}

/** Her optimistic row is the only outbound row with no sender line: it always scrolls in. */
function useFollowOwnSend(list: ListRef, rows: LogRow[]) {
  const newest = rows[0]?.message;
  const ours = newest?.direction === 'outbound' && !senderLine(newest) ? newest.id : undefined;
  useEffect(() => {
    if (ours) list.current?.scrollToOffset({ offset: 0, animated: true });
  }, [list, ours]);
}

/** Her own pull only: a background refetch (open, send, push) must not spin over the newest. */
function usePull(query: ThreadQuery) {
  const [pulling, setPulling] = useState(false);
  const onRefresh = () => {
    setPulling(true);
    void query.refetch().finally(() => setPulling(false));
  };
  return { pulling, onRefresh };
}

type ThreadLog = ReturnType<typeof useThreadLog>;

function useRows(phone: string, query: ThreadQuery, to: ThreadLog['to']) {
  // Calls merged in by time (docs/28 §5); none while calls are off.
  const calls = useThreadCalls(phone);
  const callBack = useCallBack({ phone, thread: query.data?.pages[0]?.thread ?? null });
  const rows = logRows(threadMessages(query.data), { calls, hasMore: query.hasNextPage, to });
  return { rows, callBack };
}

function useRenderItem(phone: string, log: ThreadLog, list: ListRef) {
  const { query, target, anchored } = log;
  const { rows, callBack } = useRows(phone, query, log.to);
  const more = query.hasNextPage;
  const corrections = rowCorrections(rows);
  useFollowOwnSend(list, rows);
  // A tap on a quote scrolls to the original, loading older pages if needed.
  const { lit, jump, cancel, onScrollToIndexFailed } = useJump(list, rows, query);
  const onJump = useStableHandler(jump);
  useSearchJump(list, { jump, cancel, rows });
  useAnchorJump(list, { jump, target, anchored });
  const callBackNow = useStableHandler((call: CallView) => callBack?.(call));
  const onCallBack = callBack ? callBackNow : undefined;
  // Rows get primitives and the cached message objects: memo MessageRow redraws only what changed.
  // The oldest loaded row gets its chip only once no older page can continue its day.
  const renderItem = ({ item, index }: { item: LogRow; index: number }) => (
    <MessageRow
      id={item.id}
      message={item.message}
      call={item.call}
      gap={messageGap(rows[index + 1], item)}
      day={hasDayChip(rows, index, more) ? dayLabel(item.created_at) : null}
      phone={phone}
      onJump={onJump}
      highlight={lit === item.id}
      onCallBack={onCallBack}
      correctedBy={corrections.get(item.id)}
    />
  );
  return { rows, renderItem, lit, onScrollToIndexFailed };
}

export function useMessageList(phone: string, live: ThreadQuery) {
  // `?msg=` (a search hit): the live chat, or the window around the hit (docs/37).
  const log = useThreadLog(phone, live);
  const { query, anchored } = log;
  const list = useRef<FlatList<LogRow>>(null);
  const pull = usePull(query);
  const { rows, renderItem, lit, onScrollToIndexFailed } = useRenderItem(phone, log, list);
  const onEndReached = useOlder(query);
  // Today's key redraws the day chips at midnight even without a new message.
  const today = chatDayKey(useNow(), deviceTimeZone());
  const top = useTopDay(rows, query.hasNextPage);
  // The rows seen on screen: a PDF asks its page 1 only then, never a burst.
  const seen = useSeenRows<LogRow>(top.list.onViewableItemsChanged);
  return {
    ...pull,
    list,
    rows,
    renderItem,
    onScrollToIndexFailed,
    onEndReached,
    anchored,
    top,
    seen,
    extraData: `${lit ?? ''}|${today}`,
    loadingOlder: query.isFetchingNextPage,
  };
}
