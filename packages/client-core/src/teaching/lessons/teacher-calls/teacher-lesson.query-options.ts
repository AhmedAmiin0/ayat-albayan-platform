import { teacherLessonRoutes, type LessonWindowQuery } from '@ab/schedule';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import { teacherLessonCalls } from './teacher-calls';
import type {
  TeacherLessonsQuery,
  TeacherLessonWrites,
  TeacherWritePorts,
} from './teacher-calls.types';
import { TEACHER_LESSON_WRITE_KEYS } from './teacher-lesson.keys';

/** GET /teachers/me/lessons for one window. */
export function teacherLessonsQueryOptions(
  call: Call,
  window: LessonWindowQuery,
): TeacherLessonsQuery {
  return routeQuery(call, teacherLessonRoutes.lessons, window);
}

/**
 * Her cancel, move and answers to a family request (docs/72 Part 7 items 1, 2); a refusal (409
 * conflict, lesson_started) refreshes as well, since the lesson changed under her. An empty
 * reason or note is not sent at all, as nobody typed one.
 */
export function teacherLessonWrites({ call, invalidate }: TeacherWritePorts): TeacherLessonWrites {
  const lessons = teacherLessonCalls(call);
  const onSettled = async () => {
    await Promise.all(TEACHER_LESSON_WRITE_KEYS.map((key) => invalidate(key)));
  };
  return {
    cancel: { mutationFn: (i) => lessons.cancel({ id: i.id }, { reason: i.reason }), onSettled },
    reschedule: {
      mutationFn: (i) => {
        const body = { startsAt: i.startsAt, ...(i.reason ? { reason: i.reason } : {}) };
        return lessons.reschedule({ id: i.id }, body);
      },
      onSettled,
    },
    acceptRequest: { mutationFn: (i) => lessons.acceptRequest({ id: i.requestId }), onSettled },
    declineRequest: {
      mutationFn: (i) =>
        lessons.declineRequest({ id: i.requestId }, i.note ? { note: i.note } : {}),
      onSettled,
    },
  };
}
