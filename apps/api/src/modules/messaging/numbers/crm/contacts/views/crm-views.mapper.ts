import { crmContactFiltersSchema, crmSavedViewSchema, type CrmSavedView } from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import type { CrmViewRecord } from '@/modules/messaging/numbers/crm/contacts/store';

/** Stored filters this API no longer reads open as the plain list, never a 500. */
const filtersOf = crmContactFiltersSchema.catch({ view: 'all' });

export const toView = (r: CrmViewRecord): CrmSavedView =>
  asResponse(crmSavedViewSchema, { id: r.id, name: r.name, filters: filtersOf.parse(r.filters) });
