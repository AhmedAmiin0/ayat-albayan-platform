import { lessonRoomRoutes } from '@ab/schedule';
import { type Call } from '../../../core/http';
import type { StudentLinkCalls } from './room-calls.types';

/** The student's page on a public api client; answers parsed strictly. */
export function studentLinkCalls(call: Call): StudentLinkCalls {
  return {
    view: (token) => call({ route: lessonRoomRoutes.studentLink, params: { token } }),
    join: ({ token, name }) =>
      call({ route: lessonRoomRoutes.studentJoin, params: { token }, body: { name } }),
  };
}
