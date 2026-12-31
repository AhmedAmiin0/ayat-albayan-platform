import { watchThread, type ChannelRef } from '@ab/client-core';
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
 * (RLS decides who is told); what it refreshes is watchThread's. Joined only while the screen is
 * shown and the app is in the foreground; on the way back the poll (and TanStack's focus refetch)
 * catch up.
 */
export function useChannelLive(ref: ChannelRef, { channelId, onLive }: Live): void {
  const client = useQueryClient();
  const focused = useScreenFocused();
  const active = useAppActive();
  const on = focused && active && channelId !== '';
  const { audience, studentId } = ref;
  useEffect(() => {
    if (!on) return;
    return watchThread(supabase, client, { ref: { audience, studentId }, channelId, onLive });
  }, [on, channelId, audience, studentId, client, onLive]);
}
