import type { Query, QueryClient, QueryKey } from '@tanstack/react-query';

const isReading = (query: Query): boolean => query.state.fetchStatus === 'fetching';

/**
 * Called once a saved text stands in the cached form: a read that began before the save may still
 * answer with the older text and put it back, so it is asked again.
 */
export function readAgainIfReading(client: QueryClient, queryKey: QueryKey): void {
  void client.invalidateQueries({ queryKey, refetchType: 'all', predicate: isReading });
}
