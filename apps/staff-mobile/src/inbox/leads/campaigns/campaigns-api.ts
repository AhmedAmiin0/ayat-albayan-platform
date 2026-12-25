import { crmBroadcastsCalls, crmBroadcastsMutations } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

/** The campaigns routes (/crm/broadcasts/…, 404 while crm_broadcasts_enabled is off). */
export const campaignCalls = crmBroadcastsCalls(call);

/** Each write with the keys it makes stale. */
export const campaignWrites = crmBroadcastsMutations(campaignCalls);
