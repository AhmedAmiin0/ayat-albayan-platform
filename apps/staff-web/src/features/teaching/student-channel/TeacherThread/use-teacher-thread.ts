import { cardAnswerActions, requestAnswerOptions } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { call, t } from '@ab/web-kit';
import { useOpenLesson } from '@/features/teaching/student-channel/use-open-lesson';
import type { TeacherThreadProps } from './TeacherThread.types';

/**
 * The teacher's chat with its lesson bar (banner or call), her answers to the family's
 * reschedule request cards (a refused answer is said under the bar), and a lesson resource card
 * that opens the student file holding the lesson's materials.
 */
export function useTeacherThread({ studentId }: TeacherThreadProps) {
  const client = useQueryClient();
  const navigate = useNavigate();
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
    cards: {
      ...answers.cards,
      onOpenResource: () =>
        void navigate({ to: '/teacher/students/$studentId', params: { studentId } }),
    },
    error: answers.problem ? t.teacherLessonPanel.errors[answers.problem] : null,
  };
}
