import { messageReactionRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { MessageReactionCalls } from './reaction-calls.types';

/** A staff reaction on one api client; the answer is parsed strictly. */
export function messageReactionCalls(call: Call): MessageReactionCalls {
  return {
    react: ({ params, body }) => call({ route: messageReactionRoutes.react, params, body }),
  };
}
