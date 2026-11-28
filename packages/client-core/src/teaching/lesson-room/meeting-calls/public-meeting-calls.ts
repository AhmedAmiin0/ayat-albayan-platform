import { meetingRoomRoutes } from '@ab/schedule';
import { type Call } from '../../../core/http';
import type { PublicMeetingCalls } from './meeting-calls.types';

/** The guest page of a meeting link on a public api client; answers parsed strictly. */
export function publicMeetingCalls(call: Call): PublicMeetingCalls {
  return {
    view: (token) => call({ route: meetingRoomRoutes.publicView, params: { token } }),
    join: ({ linkToken, name }) =>
      call({ route: meetingRoomRoutes.guestJoin, params: { token: linkToken }, body: { name } }),
  };
}
