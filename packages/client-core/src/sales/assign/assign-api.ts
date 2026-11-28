import { salesAssignRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { SalesAssignCalls } from './assign-api.types';

/** The admin's lead ownership calls, on one api client. */
export function salesAssignCalls(call: Call): SalesAssignCalls {
  return {
    people: () => call({ route: salesAssignRoutes.people }),
    assignUnassigned: () => call({ route: salesAssignRoutes.assignUnassigned }),
    assign: ({ leadId, profileId }) =>
      call({ route: salesAssignRoutes.assign, params: { id: leadId }, body: { profileId } }),
  };
}
