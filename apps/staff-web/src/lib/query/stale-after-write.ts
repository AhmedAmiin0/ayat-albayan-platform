import type { QueryClient, QueryKey } from '@tanstack/react-query';

/**
 * Everything under the key is old after a write: what is on the screen is read again, the rest
 * when it is next shown. A read that nobody waits for is given up first: begun before the write,
 * its late answer would pass for a new one.
 */
export async function staleAfterWrite(client: QueryClient, queryKey: QueryKey): Promise<void> {
  await client.cancelQueries({ queryKey, type: 'inactive' });
  await client.invalidateQueries({ queryKey });
}
