import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { crmContactsStaleKeys, crmLiveJoined } from '../../contacts/crm-contacts-live';
import { refreshCrmContacts } from '../../contacts/crm-contacts-refresh';
import { crmBroadcastsStaleKeys } from '../../broadcasts/crm-broadcasts-live';
import { crmInboxStaleKeys } from '../crm-inbox-live';

export async function invalidateKeys(
  client: QueryClient,
  keys: readonly QueryKey[],
): Promise<void> {
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/**
 * THE place a crm event (crm_inbox_changed, crm_contacts_changed, crm_broadcasts_changed) lands in
 * an app: the keys the
 * inbox map names go stale at once, the contacts keys throttled (crm-contacts-refresh.ts), and
 * all of them at once when the channel joins again. A section that is off holds no cached read.
 */
export const refreshCrmInbox = async (client: QueryClient, payload: unknown): Promise<void> => {
  const contacts = crmContactsStaleKeys(payload);
  await Promise.all([
    invalidateKeys(client, crmInboxStaleKeys(payload)),
    invalidateKeys(client, crmBroadcastsStaleKeys(payload)),
    crmLiveJoined(payload)
      ? invalidateKeys(client, contacts)
      : refreshCrmContacts(client, contacts),
  ]);
};
