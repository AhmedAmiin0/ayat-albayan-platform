import { meetingRoomRoutes } from '@ab/schedule';
import type { Call } from '../../../core/http';
import type { MeetingCalls } from './meeting-calls.types';

/** Internal meetings on the signed-in api client; answers parsed strictly. */
export function meetingCalls(call: Call): MeetingCalls {
  return {
    create: (body) => call({ route: meetingRoomRoutes.create, body }),
    list: () => call({ route: meetingRoomRoutes.list }),
    byLink: (token) => call({ route: meetingRoomRoutes.byLink, params: { token } }),
    end: (id) => call({ route: meetingRoomRoutes.end, params: { id } }),
    newLink: (id) => call({ route: meetingRoomRoutes.newLink, params: { id } }),
    join: (id) => call({ route: meetingRoomRoutes.join, params: { id } }),
    remove: ({ meetingId, identity }) =>
      call({ route: meetingRoomRoutes.remove, params: { id: meetingId, identity } }),
  };
}
