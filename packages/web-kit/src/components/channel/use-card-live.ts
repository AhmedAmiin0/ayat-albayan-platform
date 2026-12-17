import { cardQueryKeys, DEFAULT_CARD_KEYS, subscribeCardInserts } from '@ab/client-core';
import type { ChannelCard } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@ab/web-kit/lib/http/supabase';

/**
 * A list screen's socket (the teacher's chat list): every new card row she may read refreshes
 * the reads it makes stale (cardQueryKeys: the running lessons, the windows, the lessons), so the
 * live pills and the top bar follow a lesson's start and end without polling.
 */
export function useCardLive(): void {
  const client = useQueryClient();
  useEffect(() => {
    const onCard = (card: ChannelCard) => {
      for (const queryKey of cardQueryKeys(card, DEFAULT_CARD_KEYS)) {
        void client.invalidateQueries({ queryKey });
      }
    };
    return subscribeCardInserts(supabase, { onCard });
  }, [client]);
}
