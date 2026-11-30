import { registrationCheckRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { RegistrationCheckCalls } from './registration-check-api.types';

/** The registration check on one api client (docs/16 row 23). */
export function registrationCheckCalls(call: Call): RegistrationCheckCalls {
  return {
    check: (query) => call({ route: registrationCheckRoutes.check, query }),
  };
}
