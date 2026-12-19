import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { crmInboxStaleKeys } from '../crm-inbox-live';

export async function invalidateKeys(
  client: QueryClient,
  keys: readonly QueryKey[],
): Promise<void> {
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/** THE place a crm_inbox_changed event lands in an app: the keys it names go stale. */
export const refreshCrmInbox = (client: QueryClient, payload: unknown): Promise<void> =>
  invalidateKeys(client, crmInboxStaleKeys(payload));
