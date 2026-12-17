import type { ChannelMediaGrouping, ChannelMediaTab } from '@ab/shared';
import { channelKey } from '../channels';
import type { ChannelRef } from '../channels.types';

// Under the chat's own key: a new message refreshes the open thread and its saved media together.
export const channelMediaKeys = {
  all: (ref: ChannelRef) => [...channelKey(ref.audience, ref.studentId), 'media'] as const,
  tab: (ref: ChannelRef, tab: ChannelMediaTab, group: ChannelMediaGrouping) =>
    [...channelMediaKeys.all(ref), tab, group] as const,
};
