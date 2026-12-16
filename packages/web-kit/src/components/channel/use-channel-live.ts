import {
  cardQueryKeys,
  channelKey,
  DEFAULT_CARD_KEYS,
  subscribeChannelMessages,
  type ChannelRef,
} from '@ab/client-core';
import type { ChannelCard } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@ab/web-kit/lib/http/supabase';

interface Live {
  /** The page's channel_id; '' (closed, still loading) joins nothing. */
  channelId: string;
  /** Joined or down: the thread's poll follows it (channelPollMs). */
  onLive: (live: boolean) => void;
}

/**
 * The thread's socket: Supabase Realtime on this channel's channel_messages (RLS decides who is
 * told); a new message re-reads the thread through the API, and a card
 * also refreshes the reads it makes stale (cardQueryKeys). Never WhatsApp.
 */
export function useChannelLive(ref: ChannelRef, { channelId, onLive }: Live): void {
  const client = useQueryClient();
  const { audience, studentId } = ref;
  useEffect(() => {
    if (!channelId) return;
    const onMessage = (card: ChannelCard | null) => {
      const stale = [channelKey(audience, studentId), ...cardQueryKeys(card, DEFAULT_CARD_KEYS)];
      for (const queryKey of stale) void client.invalidateQueries({ queryKey });
    };
    return subscribeChannelMessages(supabase, { channelId, onMessage, onLive });
  }, [channelId, audience, studentId, client, onLive]);
}
