import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { crmContactsStaleKeys, crmLiveJoined } from '../../contacts/crm-contacts-live';
import { crmPipelineKeys } from '../../pipeline/crm-pipeline.keys';
import { refreshCrmBatch } from './crm-live-batch';
import { crmPipelineStaleKeys } from '../../pipeline/crm-pipeline-live';
import { crmInboxStaleKeys } from '../crm-inbox-live';

export async function invalidateKeys(
  client: QueryClient,
  keys: readonly QueryKey[],
): Promise<void> {
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/**
 * THE place a crm event (crm_inbox_changed, crm_contacts_changed) lands in an app: the keys the
 * inbox map names go stale at once, the contacts and pipeline keys throttled (crm-live-batch.ts),
 * and all of them at once when the channel joins again. A section that is off holds no cached
 * read.
 */
export const refreshCrmInbox = async (client: QueryClient, payload: unknown): Promise<void> => {
  const joined = crmLiveJoined(payload);
  const batched = [
    ...crmContactsStaleKeys(payload),
    ...(joined ? [crmPipelineKeys.all()] : crmPipelineStaleKeys(payload)),
  ];
  await Promise.all([
    invalidateKeys(client, crmInboxStaleKeys(payload)),
    joined ? invalidateKeys(client, batched) : refreshCrmBatch(client, batched),
  ]);
};
