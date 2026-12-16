import { metaAppsRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { MetaAppsCalls } from './meta-apps-api.types';

/** The saved Meta apps on one api client; secrets are written, never read. */
export function metaAppsCalls(call: Call): MetaAppsCalls {
  return {
    list: () => call({ route: metaAppsRoutes.list }),
    create: (body) => call({ route: metaAppsRoutes.create, body }),
    update: ({ id, body }) => call({ route: metaAppsRoutes.update, params: { id }, body }),
    remove: (id) => call({ route: metaAppsRoutes.remove, params: { id } }),
    putSecret: ({ value, ...params }) =>
      call({ route: metaAppsRoutes.setSecret, params, body: { value } }),
    clearSecret: (params) => call({ route: metaAppsRoutes.clearSecret, params }),
    check: (id) => call({ route: metaAppsRoutes.check, params: { id } }),
  };
}
