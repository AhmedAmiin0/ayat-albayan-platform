import { threadForwardRoutes } from '@ab/shared';
import { type Call } from '../../../core/http';
import type { ThreadForwardCalls } from './thread-forward-api.types';

/** Forwarding one message to other chats, on one api client. */
export function threadForwardCalls(call: Call): ThreadForwardCalls {
  return {
    forward: (body) => call({ route: threadForwardRoutes.forward, body }),
  };
}
