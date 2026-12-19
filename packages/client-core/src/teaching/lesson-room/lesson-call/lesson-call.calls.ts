import { lessonCallRoutes as routes } from '@ab/schedule';
import type { Call } from '../../../core/http';
import type { LessonCallCalls } from './lesson-call.types';

/** Ring to join (docs/79): the staff and the family presses; answers parsed strictly. */
export function lessonCallCalls(call: Call): LessonCallCalls {
  return {
    staffRing: ({ lessonId, studentId }) =>
      call({ route: routes.staffRing, params: { id: lessonId }, body: { studentId } }),
    familyRing: ({ studentId, lessonId }) =>
      call({ route: routes.familyRing, params: { id: studentId, lessonId } }),
  };
}
