import type { ChannelCard } from '@ab/shared';
import type { CARD_INSERTS } from './card-live';

export interface CardsChannelLike {
  on(
    type: 'postgres_changes',
    filter: typeof CARD_INSERTS,
    callback: (payload?: unknown) => void,
  ): CardsChannelLike;
  subscribe(callback?: (status: string) => void): CardsChannelLike;
}

/** The part of a Supabase client the card socket uses (a fake in tests). */
export interface CardRealtimeLike {
  channel(topic: string): CardsChannelLike;
  removeChannel(channel: CardsChannelLike): Promise<unknown>;
}

export interface CardLiveInput {
  /** A new card row the viewer may read: refresh the reads it makes stale. */
  onCard: (card: ChannelCard) => void;
}
