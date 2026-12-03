import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { LESSONS_KEY, rescheduleLesson } from '@/features/teaching/schedule/api';
import { rescheduleBody } from '@/features/teaching/schedule/reschedule/reschedule';
import type { RescheduleMoveInput } from './RescheduleForm.types';

export function useRescheduleMove(i: RescheduleMoveInput) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (override?: string) => {
      const input = {
        lesson: i.lesson,
        scope: i.scope,
        byday: i.byday,
        override,
        reason: i.reason,
      };
      const body = i.startsAt ? rescheduleBody({ ...input, startsAt: i.startsAt }) : null;
      if (!body) throw new Error('nothing picked');
      return rescheduleLesson({ id: i.lesson.id, body });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
      i.onDone(t.lessons.rescheduled);
    },
  });
}
