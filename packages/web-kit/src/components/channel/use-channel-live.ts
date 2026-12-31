import { watchThread, type ChannelRef } from '@ab/client-core';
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
 * told); what it refreshes is watchThread's. Never WhatsApp.
 */
export function useChannelLive(ref: ChannelRef, { channelId, onLive }: Live): void {
  const client = useQueryClient();
  const { audience, studentId } = ref;
  useEffect(() => {
    if (!channelId) return;
    return watchThread(supabase, client, { ref: { audience, studentId }, channelId, onLive });
  }, [channelId, audience, studentId, client, onLive]);
}
