import { activityRoutes } from '@ab/shared';
import { type Call } from '../../core/http';
import type { ActivityCalls } from './activity-api.types';

/** The admin activity log (R-NFR-08), on one api client. */
export function activityCalls(call: Call): ActivityCalls {
  return {
    list: (query) => call({ route: activityRoutes.list, query }),
  };
}
