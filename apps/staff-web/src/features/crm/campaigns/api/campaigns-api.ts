import {
  crmBroadcastsCalls,
  crmBroadcastsMutations,
  crmContactsCatalogCalls,
} from '@ab/client-core';
import { call } from '@ab/web-kit';

/** The campaigns routes (/crm/broadcasts/…, 404 while crm_broadcasts_enabled is off). */
export const campaignCalls = crmBroadcastsCalls(call);

/** Each write with the keys it makes stale. */
export const campaignWrites = crmBroadcastsMutations(campaignCalls);

/** The contacts' tags and saved views an audience is built from. */
export const audienceCalls = crmContactsCatalogCalls(call);
