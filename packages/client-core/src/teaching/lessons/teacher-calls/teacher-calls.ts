import { teacherLessonRoutes, teacherMeRoutes } from '@ab/schedule';
import type { Call } from '../../../core/http';
import type { TeacherLessonCalls } from './teacher-calls.types';

/** Her own profile, week, cancel, move, attendance and answers; every answer parsed strictly. */
export function teacherLessonCalls(call: Call): TeacherLessonCalls {
  return {
    me: () => call({ route: teacherMeRoutes.me }),
    lessons: (query) => call({ route: teacherLessonRoutes.lessons, query }),
    cancel: (params, body) => call({ route: teacherLessonRoutes.cancel, params, body }),
    reschedule: (params, body) => call({ route: teacherLessonRoutes.reschedule, params, body }),
    confirm: (params, body) => call({ route: teacherLessonRoutes.confirm, params, body }),
    acceptRequest: (params) => call({ route: teacherLessonRoutes.acceptRequest, params }),
    declineRequest: (params, body) =>
      call({ route: teacherLessonRoutes.declineRequest, params, body }),
  };
}
