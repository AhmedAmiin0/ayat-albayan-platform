import { cardAnswerActions, requestAnswerOptions } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { call, t } from '@ab/web-kit';
import { useOpenLesson } from '@/features/teaching/student-channel/use-open-lesson';
import type { TeacherThreadProps } from './TeacherThread.types';

/**
 * The teacher's chat with its lesson bar (banner or call) and her answers to the family's
 * reschedule request cards; a refused answer is said under the bar.
 */
export function useTeacherThread({ studentId }: TeacherThreadProps) {
  const client = useQueryClient();
  const options = requestAnswerOptions({
    call,
    invalidate: (queryKey) => client.invalidateQueries({ queryKey }),
  });
  const accept = useMutation(options.accept);
  const decline = useMutation(options.decline);
  const answers = cardAnswerActions({ accept, decline });
  return {
    refs: { audience: 'teacher', studentId } as const,
    join: useOpenLesson(),
    cards: answers.cards,
    error: answers.problem ? t.teacherLessonPanel.errors[answers.problem] : null,
  };
}
