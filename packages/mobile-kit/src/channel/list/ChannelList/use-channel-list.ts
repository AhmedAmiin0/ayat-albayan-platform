import { answeredRequestIds, threadMessages } from '@ab/client-core';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useMarkRead } from '../../use-mark-read';
import { useChannelRows } from '../use-channel-rows';
import { useFloatingDay } from '../use-floating-day';
import { useJump } from '../use-jump';
import { useNewest } from '../use-newest';
import type { ChannelListProps } from './ChannelList.types';

/** A participant's read mark follows the newest message that was on the screen (docs/31 §2). */
export function useChannelList({
  refs,
  query,
  mode,
}: Pick<ChannelListProps, 'refs' | 'query' | 'mode'>) {
  const pages = query.data?.pages;
  const messages = threadMessages(pages);
  const { rows, clock } = useChannelRows({ pages, more: query.hasNextPage });
  const { listRef, lit, jump, onScrollToIndexFailed } = useJump(rows);
  const floating = useFloatingDay();
  const newest = useNewest({ refs, listRef, messages });
  useMarkRead(refs, { enabled: mode === 'write', at: newest.seen });
  const answered = answeredRequestIds(messages);
  const scroll = {
    ...floating.scroll,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      floating.scroll.onScroll(e);
      newest.onScroll(e);
    },
  };
  return {
    ...{ rows, clock, listRef, lit, jump, onScrollToIndexFailed },
    ...{ floating, answered, newest, scroll },
  };
}
