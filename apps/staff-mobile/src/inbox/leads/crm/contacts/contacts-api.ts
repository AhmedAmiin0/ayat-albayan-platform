import {
  crmContactsCalls,
  crmContactsCatalogCalls,
  crmContactsCatalogMutations,
  crmContactsMutations,
} from '@ab/client-core';
import { call } from '@ab/mobile-kit';

/** The contacts section's routes (/crm/contacts…, 404 while crm_contacts_enabled is off). */
export const contactCalls = crmContactsCalls(call);
export const catalogCalls = crmContactsCatalogCalls(call);

/** Each write with the keys it makes stale. */
export const contactWrites = crmContactsMutations(contactCalls);
export const catalogWrites = crmContactsCatalogMutations(catalogCalls);
