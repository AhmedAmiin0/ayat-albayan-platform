import { answeredRequestIds, threadMessages } from '@ab/client-core';
import { useFloatingDay } from '../use-floating-day';
import { useChannelRows } from '../use-channel-rows';
import { useJump } from '../use-jump';
import type { ChannelListProps } from './ChannelList.types';

export function useChannelList({ query }: Pick<ChannelListProps, 'query'>) {
  const { rows, clock } = useChannelRows({
    pages: query.data?.pages,
    more: query.hasNextPage,
  });
  const { listRef, lit, jump, onScrollToIndexFailed } = useJump(rows);
  const floating = useFloatingDay();
  const answered = answeredRequestIds(threadMessages(query.data?.pages));
  return { rows, clock, listRef, lit, jump, onScrollToIndexFailed, floating, answered };
}
