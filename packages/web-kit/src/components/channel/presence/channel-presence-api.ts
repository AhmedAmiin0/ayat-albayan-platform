import { channelPresenceKey, type ChannelAudience } from '@ab/client-core';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { channelCalls } from '@ab/web-kit/components/channel/api';
import type { ChannelRef as PresenceChat } from '@ab/client-core';

// The chat header's presence (docs/33): last seen from the API, online now from the socket
// (use-presence-watch).

/**
 * The chat header's people; last seen moves at most once a minute (the API's throttle). Re-read on
 * each tick of the thread's one clock (`now` in the key, no timer of its own); the last answer
 * stays shown meanwhile.
 */
export const channelPresenceQuery = ({ audience, studentId }: PresenceChat, now: Date) =>
  queryOptions({
    queryKey: [...channelPresenceKey(audience, studentId), now.getTime()],
    queryFn: () => channelCalls[audience].presence(studentId),
    placeholderData: keepPreviousData,
  });
