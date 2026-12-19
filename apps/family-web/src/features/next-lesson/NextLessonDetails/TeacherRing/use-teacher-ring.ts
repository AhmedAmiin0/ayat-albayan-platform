import {
  familyLessonCallQueryOptions,
  lessonCallCalls,
  lessonCallKeys,
  ringButtonView,
} from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call, ringRefusalText, teacherLabel } from '@ab/web-kit';
import type { TeacherRingProps, TeacherRingView } from './TeacherRing.types';

const api = lessonCallCalls(call);

/** The server's gate for this student's lesson; a press, refused or not, reads it again. */
export function useTeacherRing({ lesson, student }: TeacherRingProps): TeacherRingView {
  const client = useQueryClient();
  const input = { studentId: student.id, lessonId: lesson.id };
  const state = useQuery(familyLessonCallQueryOptions(call, input));
  const press = useMutation({
    mutationFn: () => api.familyRing(input),
    onSettled: () => client.invalidateQueries({ queryKey: lessonCallKeys.family.all }),
  });
  return {
    view: ringButtonView(state.data, 'to_teacher'),
    teacher: teacherLabel(lesson.teacher),
    refusal: ringRefusalText(press.error),
    busy: press.isPending,
    ring: () => press.mutate(),
  };
}
