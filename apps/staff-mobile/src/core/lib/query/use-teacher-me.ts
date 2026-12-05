import { teacherLessonCalls } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';

const lessons = teacherLessonCalls(call);

/** GET /teachers/me: name, tz, link, students. 404 `teacher_not_linked` without a teachers row. */
export function useTeacherMe(enabled = true) {
  return useQuery({ queryKey: pathKey('/teachers/me'), queryFn: () => lessons.me(), enabled });
}
