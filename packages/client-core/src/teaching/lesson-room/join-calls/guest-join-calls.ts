import { lessonJoinRoutes } from '@ab/schedule';
import { type Call } from '../../../core/http';
import type { GuestJoinCalls } from './join-calls.types';

/** A lesson's guest link on a public api client; answers parsed strictly. */
export function guestJoinCalls(call: Call): GuestJoinCalls {
  return {
    join: ({ linkToken, name }) =>
      call({ route: lessonJoinRoutes.guestJoin, params: { linkToken }, body: { name } }),
  };
}
