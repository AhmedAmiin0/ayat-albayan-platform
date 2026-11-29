import { guardianRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { GuardianCalls } from './guardians-api.types';

/** Guardians (R-STU-02, R-STU-04, admin only) on one api client, paths and answers from routes. */
export function guardianCalls(call: Call): GuardianCalls {
  return {
    get: (id) => call({ route: guardianRoutes.get, params: { id } }),
    update: (id, body) => call({ route: guardianRoutes.update, params: { id }, body }),
    removePhone: (params) => call({ route: guardianRoutes.removePhone, params }),
  };
}
