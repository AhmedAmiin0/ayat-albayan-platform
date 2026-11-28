import { customConfigRoutes } from '@ab/settings';
import { type Call } from '../../../core/http';
import type { CustomConfigCalls } from './custom-config-api.types';

/** The free-form custom values (admin); the API audits every write. */
export function customConfigCalls(call: Call): CustomConfigCalls {
  return {
    list: () => call({ route: customConfigRoutes.list }),
    put: ({ key, body }) => call({ route: customConfigRoutes.put, params: { key }, body }),
    remove: (key) => call({ route: customConfigRoutes.remove, params: { key } }),
  };
}
