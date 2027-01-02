import { channelMode, liveChannelId } from '@ab/client-core';
import { useState } from 'react';
import type { ChannelRef } from '@ab/client-core';
import { useChannel } from '../channel-api';
import { useChannelLive } from '../use-channel-live';

/**
 * The thread's data (docs/31 §2): its pages, live over the socket once joined and polled as the
 * fallback; its mode (write, read, closed: channelMode) and its newest page.
 */
export function useChannelThread(refs: ChannelRef) {
  const [live, setLive] = useState(false);
  const query = useChannel(refs, live);
  const first = query.data?.pages[0];
  const mode = channelMode(refs.audience, first);
  useChannelLive(refs, { channelId: liveChannelId(mode, first), onLive: setLive });
  return { query, mode, first };
}
