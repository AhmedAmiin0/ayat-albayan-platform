import type { ChannelCard } from '@ab/shared';
import { realtimeCardOf } from '../card-keys';
import type { CardLiveInput, CardRealtimeLike, CardsChannelLike } from './card-live.types';

// The chat list's socket: Supabase Realtime postgres_changes on new card rows of every channel
// the viewer may read (RLS can_read_channel, migration 971, limits the rows). A nudge only: the
// card names the reads it makes stale (cardQueryKeys), which re-read through the API.

/** New card rows only: a plain message or an edit never changes a lesson read. */
export const CARD_INSERTS = {
  event: 'INSERT',
  schema: 'public',
  table: 'channel_messages',
  filter: 'kind=eq.card',
} as const;

const noop = (): void => undefined;

const join = (realtime: CardRealtimeLike, onCard: (card: ChannelCard) => void) =>
  realtime
    .channel(`channel_cards:${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', CARD_INSERTS, (payload) => {
      const card = realtimeCardOf(payload);
      if (!card) return;
      onCard(card);
    })
    .subscribe();

const joinSafely = (
  realtime: CardRealtimeLike,
  onCard: (card: ChannelCard) => void,
): CardsChannelLike | null => {
  try {
    return typeof realtime.channel === 'function' ? join(realtime, onCard) : null;
  } catch {
    return null;
  }
};

/**
 * Joins the card inserts on a topic of its own; returns the leave. Realtime missing or failing
 * joins nothing: the reads keep their stale time and focus refetch.
 */
export function subscribeCardInserts(realtime: CardRealtimeLike, input: CardLiveInput): () => void {
  const joined = joinSafely(realtime, input.onCard);
  if (!joined) return noop;
  return () => void realtime.removeChannel(joined).catch(noop);
}
