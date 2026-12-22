import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { crmContactsStaleKeys } from '../../contacts/crm-contacts-live';
import { refreshCrmContacts } from '../../contacts/crm-contacts-refresh';
import { crmInboxStaleKeys } from '../crm-inbox-live';

export async function invalidateKeys(
  client: QueryClient,
  keys: readonly QueryKey[],
): Promise<void> {
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/**
 * THE place a crm event (crm_inbox_changed, crm_contacts_changed) lands in an app: the keys the
 * inbox map names go stale at once, the contacts keys throttled (crm-contacts-refresh.ts). A
 * section that is off holds no cached read to refresh.
 */
export const refreshCrmInbox = async (client: QueryClient, payload: unknown): Promise<void> => {
  await Promise.all([
    invalidateKeys(client, crmInboxStaleKeys(payload)),
    refreshCrmContacts(client, crmContactsStaleKeys(payload)),
  ]);
};
