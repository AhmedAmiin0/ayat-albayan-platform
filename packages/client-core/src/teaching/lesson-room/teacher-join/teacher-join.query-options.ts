import { teacherJoinRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { TeacherJoinTargetQuery } from './teacher-join.types';
import { untilRoomOpens } from './until-room-opens';

/**
 * Where the signed-in teacher's join link (api.ayatalbayan.com/join/<token>) leads: the lesson's
 * room in the app or its external meeting link. Any token the API will not answer is a 404.
 * The answer acts once (it opens a room or a tab), so a saved or cached one must never replay it.
 */
export function teacherJoinTargetQueryOptions(call: Call, token: string): TeacherJoinTargetQuery {
  return {
    ...routeQuery(call, teacherJoinRoutes.target, { token }),
    meta: { noPersist: true },
    gcTime: 0,
    retry: false,
    // poll: a room opens by the clock alone, so no event tells of it.
    refetchInterval: untilRoomOpens,
  };
}
