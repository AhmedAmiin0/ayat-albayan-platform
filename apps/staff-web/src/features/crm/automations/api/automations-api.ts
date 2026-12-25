import { automationsCalls, automationsMutations } from '@ab/client-core';
import { call } from '@ab/web-kit';

/** The automations routes (/crm/automations/…, 404 while crm_automations_enabled is off). */
export const automationCalls = automationsCalls(call);

/** Each write with the keys it makes stale. */
export const automationWrites = automationsMutations(automationCalls);
