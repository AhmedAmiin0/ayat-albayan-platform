import { publicConfigRoutes } from '@ab/settings';
import type { Call } from '../../../core/http';
import type { PublicConfigCalls } from './public-config-api.types';

/** GET /settings/public (no login): the settings and custom values every app may read. */
export function publicConfigCalls(call: Call): PublicConfigCalls {
  return {
    get: () => call({ route: publicConfigRoutes.get }),
  };
}
