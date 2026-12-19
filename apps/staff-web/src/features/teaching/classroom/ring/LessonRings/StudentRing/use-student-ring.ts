import {
  lessonCallCalls,
  lessonCallKeys,
  ringButtonView,
  staffLessonCallQueryOptions,
} from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call, ringRefusalText } from '@ab/web-kit';
import type { StudentRingProps, StudentRingView } from './StudentRing.types';

const api = lessonCallCalls(call);

/** The server's gate for this student; a press, refused or not, reads the state again. */
export function useStudentRing({ lessonId, student }: StudentRingProps): StudentRingView {
  const client = useQueryClient();
  const input = { lessonId, studentId: student.id };
  const state = useQuery(staffLessonCallQueryOptions(call, input));
  const press = useMutation({
    mutationFn: () => api.staffRing(input),
    onSettled: () => client.invalidateQueries({ queryKey: lessonCallKeys.staff.all }),
  });
  return {
    view: ringButtonView(state.data, 'to_student'),
    refusal: ringRefusalText(press.error),
    busy: press.isPending,
    ring: () => press.mutate(),
  };
}
