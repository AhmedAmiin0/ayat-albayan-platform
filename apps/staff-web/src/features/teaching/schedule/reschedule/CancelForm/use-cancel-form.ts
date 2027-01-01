import { routeForm } from '@ab/client-core';
import { CANCEL_BY } from '@ab/catalog';
import { lessonActionRoutes, type CancelRequest } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t, useAppForm } from '@ab/web-kit';
import { cancelLesson, LESSON_ERROR_TEXT, LESSONS_KEY } from '@/features/teaching/schedule/api';
import { useSharedCourse } from '@/features/teaching/course-shared';
import { CORRECT_BY } from '@/features/teaching/schedule/correct/correct-by';
import type { CancelFormProps } from './CancelForm.types';

const DONE = { one: t.lessons.cancelled, rule: t.lessons.seriesCancelled } as const;

/** Package consumption is the API's call: teacher/admin never, student per setting (R-SCH-07). */
export function useCancelForm({ lesson, onDone, correction }: CancelFormProps) {
  const queryClient = useQueryClient();
  const shared = useSharedCourse();
  const cancel = useMutation({
    mutationFn: (body: CancelRequest) => cancelLesson({ id: lesson.id, body }),
    onSuccess: async (_rows, body) => {
      await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
      onDone(correction ? t.lessons.correct.done : DONE[body.scope]);
    },
  });
  const form = useAppForm(
    routeForm({
      route: lessonActionRoutes.cancel,
      defaultValues: { scope: 'one', by: correction ?? 'admin', reason: '' },
      send: cancel.mutateAsync,
    }),
  );
  return {
    form,
    title: correction ? t.lessons.correct.title : t.lessons.cancelTitle,
    byOptions: correction ? CORRECT_BY : CANCEL_BY,
    messages: { ...LESSON_ERROR_TEXT, ...shared.messagesOf(cancel.error) },
  };
}
