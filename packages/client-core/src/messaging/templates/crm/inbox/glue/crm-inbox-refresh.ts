import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { crmContactsStaleKeys } from '../../contacts/crm-contacts-live';
import { crmInboxStaleKeys } from '../crm-inbox-live';

export async function invalidateKeys(
  client: QueryClient,
  keys: readonly QueryKey[],
): Promise<void> {
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/**
 * THE place a crm event (crm_inbox_changed, crm_contacts_changed) lands in an app: the keys the
 * inbox and contacts maps name go stale. A section that is off holds no cached read to refresh.
 */
export const refreshCrmInbox = (client: QueryClient, payload: unknown): Promise<void> =>
  invalidateKeys(client, [...crmInboxStaleKeys(payload), ...crmContactsStaleKeys(payload)]);
