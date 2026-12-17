import type { ChannelMediaGrouping, ChannelMediaPage, ChannelMediaTab } from '@ab/shared';
import type { ChannelRef } from '../channels.types';

/** One tab of one chat's saved media, as the viewer asked for it. */
export interface ChannelMediaAsk {
  ref: ChannelRef;
  tab: ChannelMediaTab;
  group: ChannelMediaGrouping;
  /** The viewer's zone: the server cuts the days of by_date in it. */
  tz: string;
}

/** useInfiniteQuery's options (plain: client-core has no react-query). */
export interface ChannelMediaPagesOptions {
  queryKey: readonly unknown[];
  queryFn: (ctx: { pageParam: string | undefined }) => Promise<ChannelMediaPage>;
  initialPageParam: string | undefined;
  getNextPageParam: (last: ChannelMediaPage) => string | undefined;
  enabled: boolean;
  staleTime: number;
}

export interface ChannelMediaPageAsk {
  studentId: string;
  query: { tab: ChannelMediaTab; group: ChannelMediaGrouping; tz: string; before?: string };
}
