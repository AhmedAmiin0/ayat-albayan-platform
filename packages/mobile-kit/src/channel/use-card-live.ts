import { cardQueryKeys, DEFAULT_CARD_KEYS, subscribeCardInserts } from '@ab/client-core';
import type { ChannelCard } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '../lib/http/supabase';
import { useAppActive } from '../lib/presence/use-app-active';
import { useScreenFocused } from '../ui/connecting/use-screen-focus';

/**
 * A list screen's socket (the teacher's chat list): every new card row she may read refreshes
 * the reads it makes stale (cardQueryKeys), so the live pills and the top bar follow a lesson's
 * start and end without polling. Joined only while the screen is shown and the app is in front;
 * on the way back TanStack's focus refetch catches up.
 */
export function useCardLive(): void {
  const client = useQueryClient();
  const focused = useScreenFocused();
  const active = useAppActive();
  const on = focused && active;
  useEffect(() => {
    if (!on) return;
    const onCard = (card: ChannelCard) => {
      for (const queryKey of cardQueryKeys(card, DEFAULT_CARD_KEYS)) {
        void client.invalidateQueries({ queryKey });
      }
    };
    return subscribeCardInserts(supabase, { onCard });
  }, [on, client]);
}
