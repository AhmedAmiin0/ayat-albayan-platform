import { lineCheckRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { LineCheckCalls } from './line-check-api.types';

/** The WhatsApp lines check, on one api client. */
export function lineCheckCalls(call: Call): LineCheckCalls {
  return {
    check: () => call({ route: lineCheckRoutes.check }),
  };
}
