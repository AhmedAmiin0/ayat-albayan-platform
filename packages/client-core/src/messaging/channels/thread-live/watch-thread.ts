import type { ChannelCard } from '@ab/shared';
import type { QueryClient } from '@tanstack/react-query';
import { subscribeChannelMessages, type ChannelRealtimeLike } from '../channel-live';
import { channelKey } from '../channels';
import { cardQueryKeys, DEFAULT_CARD_KEYS } from '../lesson-live/card-keys';
import { joinTracker } from './thread-live.store';
import type { ThreadWatch } from './thread-live.types';

/**
 * The thread's socket for both kits; returns the leave. A message re-reads the thread through the
 * API, and a card also the reads it makes stale (cardQueryKeys). A join reads the running meeting
 * again.
 */
export function watchThread(
  realtime: ChannelRealtimeLike,
  client: QueryClient,
  { ref, channelId, onLive }: ThreadWatch,
): () => void {
  const refresh = (stale: readonly (readonly unknown[])[]) => {
    for (const queryKey of stale) void client.invalidateQueries({ queryKey });
  };
  const onMessage = (card: ChannelCard | null) =>
    refresh([channelKey(ref.audience, ref.studentId), ...cardQueryKeys(card, DEFAULT_CARD_KEYS)]);
  const track = joinTracker(ref);
  const told = (live: boolean) => {
    // A meeting may have ended while nothing was heard, and from here on its read is not polled.
    if (track(live) && live) refresh(DEFAULT_CARD_KEYS.meetings());
    onLive(live);
  };
  return subscribeChannelMessages(realtime, { channelId, onMessage, onLive: told });
}
