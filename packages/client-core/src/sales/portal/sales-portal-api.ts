import { salesPortalRoutes } from '@ab/shared';
import { type Call } from '../../core/http';
import type { SalesPortalCalls } from './sales-portal-api.types';

/** The salesperson's own portal reads, on one api client. */
export function salesPortalCalls(call: Call): SalesPortalCalls {
  return {
    subscriptions: (kind) => call({ route: salesPortalRoutes.subscriptions, query: { kind } }),
  };
}
