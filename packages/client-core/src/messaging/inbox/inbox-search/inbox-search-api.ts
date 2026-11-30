import { inboxSearchRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { InboxSearchCalls } from './inbox-search-api.types';

/** The inbox's message search on one api client; every page parsed strictly. */
export function inboxSearchCalls(call: Call): InboxSearchCalls {
  return {
    messages: (query) => call({ route: inboxSearchRoutes.messages, query }),
    chat: (params, query) => call({ route: inboxSearchRoutes.chat, params, query }),
  };
}
