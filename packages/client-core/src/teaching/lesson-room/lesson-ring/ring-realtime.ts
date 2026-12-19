import type { RingChannelLike, RingChanges, RingRealtime, RingWatch } from './lesson-ring.types';

// A nudge, not a data path: an answer to a ring of this lesson that the login started (RLS) makes
// the ring state re-read through the API.

/**
 * Listens on a topic of its own (a quick resubscribe never reuses the channel still leaving) and
 * returns the unsubscribe. Realtime missing or failing: nothing, the edge timer still re-reads.
 */
export function subscribeRings(realtime: RingRealtime, watch: RingWatch): () => void {
  const changes: RingChanges = {
    event: 'UPDATE',
    schema: 'public',
    table: 'lesson_rings',
    filter: `lesson_id=eq.${watch.lessonId}`,
  };
  let channel: RingChannelLike | null = null;
  try {
    channel = realtime
      .channel(`lesson_rings:${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', changes, watch.onChange)
      .subscribe();
  } catch {
    channel = null;
  }
  return () => {
    if (channel) void realtime.removeChannel(channel).catch(() => undefined);
  };
}
