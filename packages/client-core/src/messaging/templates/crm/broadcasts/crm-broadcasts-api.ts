import { crmBroadcastRoutes as routes } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { CrmBroadcastsCalls } from './crm-broadcasts-api.types';

/** The campaigns routes (docs/77-crm-campaigns-plan Task 6) on one api client. */
export function crmBroadcastsCalls(call: Call): CrmBroadcastsCalls {
  return {
    list: (query) => call({ route: routes.list, query }),
    create: (body) => call({ route: routes.create, body }),
    templates: () => call({ route: routes.templates }),
    one: (id) => call({ route: routes.read, params: { id } }),
    patch: ({ id, body }) => call({ route: routes.patch, params: { id }, body }),
    preview: (id) => call({ route: routes.preview, params: { id } }),
    test: (id) => call({ route: routes.test, params: { id } }),
    start: ({ id, body }) => call({ route: routes.start, params: { id }, body }),
    move: ({ id, body }) => call({ route: routes.move, params: { id }, body }),
    tag: ({ id, body }) => call({ route: routes.tag, params: { id }, body }),
    people: ({ id, ...query }) => call({ route: routes.people, params: { id }, query }),
  };
}
