import { t } from '@ab/mobile-kit';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useJoin } from '@/lessons';
import { joinFromChat } from './chat-join.helpers';

/** The bar's join: the lesson read fresh, then entered as its card enters it (useJoin). */
export function useChatJoin(studentId: string) {
  const client = useQueryClient();
  const enter = useJoin(studentId);
  const join = useMutation({
    mutationFn: (lessonId: string) =>
      joinFromChat({ client, studentId, lessonId, enter: enter.mutateAsync }),
  });
  return {
    join: (lessonId: string) => join.mutate(lessonId),
    busy: join.isPending,
    isError: join.isError,
    reset: join.reset,
    error: join.error ? t.portal.app.lesson.joinFailed : null,
  };
}
