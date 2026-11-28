import { lessonRoomRoutes } from '@ab/schedule';
import { type Call } from '../../../core/http';
import type { LessonRoomCalls } from './room-calls.types';

/** A lesson's room and the student's link on the signed-in api client; answers parsed strictly. */
export function lessonRoomCalls(call: Call): LessonRoomCalls {
  return {
    openRoom: (id) => call({ route: lessonRoomRoutes.open, params: { id } }),
    issueStudentLink: (id) => call({ route: lessonRoomRoutes.issueStudentLink, params: { id } }),
  };
}
