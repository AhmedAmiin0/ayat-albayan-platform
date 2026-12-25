import { salesSubscribeRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { SalesSubscribeCalls } from './subscribe-api.types';

/** Her package writes from a sales chat, on one api client. */
export function salesSubscribeCalls(call: Call): SalesSubscribeCalls {
  return {
    teachers: (query = {}) => call({ route: salesSubscribeRoutes.teachers, query }),
    quote: (body) => call({ route: salesSubscribeRoutes.quote, body }),
    create: (body) => call({ route: salesSubscribeRoutes.create, body }),
    cancel: ({ subscriptionId, body }) =>
      call({ route: salesSubscribeRoutes.cancel, params: { id: subscriptionId }, body }),
  };
}
