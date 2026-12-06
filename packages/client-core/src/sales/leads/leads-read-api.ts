import { leadReadRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { LeadReadCalls } from './leads-api.types';

/** The admin's lead inbox, on one api client (R-LEAD-01). */
export function leadReadCalls(call: Call): LeadReadCalls {
  return {
    list: (query) => call({ route: leadReadRoutes.list, query }),
    statusCounts: (query) => call({ route: leadReadRoutes.statusCounts, query }),
  };
}
