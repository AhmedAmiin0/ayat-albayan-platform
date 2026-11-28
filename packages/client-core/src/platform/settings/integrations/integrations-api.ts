import { integrationRoutes } from '@ab/catalog';
import { type Call } from '../../../core/http';
import type { IntegrationCalls } from './integrations-api.types';

/** Integration keys (admin): a secret is write-only and never in an answer. */
export function integrationCalls(call: Call): IntegrationCalls {
  return {
    list: () => call({ route: integrationRoutes.list }),
    saveValues: (body) => call({ route: integrationRoutes.saveValues, body }),
    saveSecret: ({ key, value }) =>
      call({ route: integrationRoutes.saveSecret, params: { key }, body: { value } }),
    clearSecret: (key) => call({ route: integrationRoutes.clearSecret, params: { key } }),
    probeStorage: () => call({ route: integrationRoutes.storageProbe }),
  };
}
