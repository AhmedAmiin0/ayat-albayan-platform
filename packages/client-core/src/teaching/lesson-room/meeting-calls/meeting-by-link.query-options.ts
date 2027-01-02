import { meetingRoomRoutes } from '@ab/schedule';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { MeetingByLinkQuery } from './meeting-calls.types';

/**
 * The meeting a signed-in staff member's link names. The answer acts once (it opens the room), so
 * a saved or cached one must never replay it.
 */
export function meetingByLinkQueryOptions(call: Call, token: string): MeetingByLinkQuery {
  return {
    ...routeQuery(call, meetingRoomRoutes.byLink, { token }),
    meta: { noPersist: true },
    gcTime: 0,
    retry: false,
  };
}
