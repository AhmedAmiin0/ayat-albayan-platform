import { crmInboxCalls, crmInboxMutations, crmInboxStaleKeys } from '@ab/client-core';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';

/** The gated inbox's routes (/crm/inbox/…, 404 while crm_inbox_enabled is off). */
export const crmCalls = crmInboxCalls(call);

/** Each write with the keys it makes stale. */
export const crmWrites = crmInboxMutations(crmCalls);

export async function invalidateAll(client: QueryClient, keys: readonly QueryKey[]): Promise<void> {
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/** THE place a crm_inbox_changed event lands on the phone: the keys it names go stale. */
export const refreshCrm = (client: QueryClient, payload: unknown): Promise<void> =>
  invalidateAll(client, crmInboxStaleKeys(payload));
