import type { useThread } from '@/inbox/thread/hooks/use-thread';
import { useRef } from 'react';

type ThreadQuery = ReturnType<typeof useThread>;

/**
 * Reaching the top loads the next older page by itself, as WhatsApp: one at a time (the list can
 * report the end twice before isFetchingNextPage turns true), only while there is one.
 */
export function useOlder(query: ThreadQuery) {
  const asking = useRef(false);
  return () => {
    if (!query.hasNextPage || query.isFetchingNextPage || asking.current) return;
    asking.current = true;
    void Promise.resolve(query.fetchNextPage({ cancelRefetch: false })).finally(
      () => (asking.current = false),
    );
  };
}
