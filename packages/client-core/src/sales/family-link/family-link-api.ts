import { leadFamilyRoutes } from '@ab/shared';
import { type Call } from '../../core/http';
import type { LeadFamilyCalls } from './family-link-api.types';

/** A lead's number joins an existing family by its generated code, on one api client. */
export function leadFamilyCalls(call: Call): LeadFamilyCalls {
  return {
    link: ({ leadId, code }) =>
      call({ route: leadFamilyRoutes.link, params: { id: leadId }, body: { code } }),
  };
}
