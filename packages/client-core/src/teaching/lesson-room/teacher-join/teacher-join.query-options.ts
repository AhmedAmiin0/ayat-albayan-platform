import { teacherJoinRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { TeacherJoinTargetQuery } from './teacher-join.types';

/**
 * Where the signed-in teacher's join link (api.ayatalbayan.com/join/<token>) leads: the lesson's
 * room in the app or its external meeting link. Any token the API will not answer is a 404.
 */
export function teacherJoinTargetQueryOptions(call: Call, token: string): TeacherJoinTargetQuery {
  return routeQuery(call, teacherJoinRoutes.target, { token });
}
