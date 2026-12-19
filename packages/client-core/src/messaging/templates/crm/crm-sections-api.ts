import { crmSectionRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { CrmSectionCalls, CrmSectionsQuery } from './crm-sections-api.types';

/** The the communication sections page switches (docs/77 §5) on one api client. */
export function crmSectionCalls(call: Call): CrmSectionCalls {
  return {
    view: () => call({ route: crmSectionRoutes.view }),
    save: ({ section, on }) =>
      call({ route: crmSectionRoutes.save, params: { section }, body: { on } }),
  };
}

/** GET /admin/crm/sections as queryOptions (settings.read). */
export const crmSectionsQuery = (call: Call): CrmSectionsQuery =>
  routeQuery(call, crmSectionRoutes.view, {});
