import { crmInboxCalls, crmInboxMutations } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

/** The gated inbox's routes (/crm/inbox/…, 404 while crm_inbox_enabled is off). */
export const crmCalls = crmInboxCalls(call);

/** Each write with the keys it makes stale. */
export const crmWrites = crmInboxMutations(crmCalls);
