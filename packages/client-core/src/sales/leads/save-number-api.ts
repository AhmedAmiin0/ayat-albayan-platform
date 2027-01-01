import { saveNumberRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { SaveNumberCalls } from './leads-api.types';

/** Staff save the number of a chat the academy started, on one api client (R-LEAD-01). */
export function saveNumberCalls(call: Call): SaveNumberCalls {
  return {
    save: (phone) => call({ route: saveNumberRoutes.save, params: { phone } }),
  };
}
