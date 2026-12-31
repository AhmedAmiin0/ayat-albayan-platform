import {
  cardQueryKeys,
  channelKey,
  DEFAULT_CARD_KEYS,
  joinTracker,
  subscribeChannelMessages,
  type ChannelRef,
} from '@ab/client-core';
import type { ChannelCard } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '../lib/http/supabase';
import { useAppActive } from '../lib/presence/use-app-active';
import { useScreenFocused } from '../ui/connecting/use-screen-focus';

interface Live {
  /** The page's channel_id; '' (closed, still loading) joins nothing. */
  channelId: string;
  /** Joined or down: the thread's poll follows it (channelPollMs). */
  onLive: (live: boolean) => void;
}

/**
 * The thread's socket: Supabase Realtime on this channel's channel_messages
 * (RLS decides who is told); a new message re-reads the thread through the API, and a card
 * also refreshes the reads it makes stale (cardQueryKeys). Joined only while
 * the screen is shown and the app is in the foreground; on the way back the poll (and TanStack's
 * focus refetch) catch up.
 */
export function useChannelLive(ref: ChannelRef, { channelId, onLive }: Live): void {
  const client = useQueryClient();
  const focused = useScreenFocused();
  const active = useAppActive();
  const on = focused && active && channelId !== '';
  const { audience, studentId } = ref;
  useEffect(() => {
    if (!on) return;
    const onMessage = (card: ChannelCard | null) => {
      const stale = [channelKey(audience, studentId), ...cardQueryKeys(card, DEFAULT_CARD_KEYS)];
      for (const queryKey of stale) void client.invalidateQueries({ queryKey });
    };
    const track = joinTracker({ audience, studentId });
    const missed = DEFAULT_CARD_KEYS.meetings();
    const told = (live: boolean) => {
      // A meeting may have ended while nothing was heard, and from here on its read is not polled.
      if (track(live) && live)
        for (const queryKey of missed) void client.invalidateQueries({ queryKey });
      onLive(live);
    };
    return subscribeChannelMessages(supabase, { channelId, onMessage, onLive: told });
  }, [on, channelId, audience, studentId, client, onLive]);
}
