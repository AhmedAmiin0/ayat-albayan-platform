import { crmDealCalls, crmDealMoveMutation, crmDealWriteMutation } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

/** The deal routes (custom source only; 409 source_changed on lead statuses, 404 while off). */
export const dealCalls = crmDealCalls(call);

/** A deal move and a new deal, with the deal reads each makes stale. */
export const dealMove = crmDealMoveMutation(dealCalls);
export const dealCreate = crmDealWriteMutation(dealCalls);
