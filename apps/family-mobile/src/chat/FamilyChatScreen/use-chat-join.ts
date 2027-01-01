import { t, useFocusCheck } from '@ab/mobile-kit';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useJoin } from '@/lessons';
import { joinFromChat } from './chat-join.helpers';

/**
 * The bar's join: the lesson read fresh, then entered as its card enters it (useJoin), while the
 * chat is still in front.
 */
export function useChatJoin(studentId: string) {
  const client = useQueryClient();
  const here = useFocusCheck();
  const enter = useJoin(studentId, here);
  const join = useMutation({
    mutationFn: (lessonId: string) =>
      joinFromChat({ client, studentId, lessonId, enter: enter.mutateAsync, here }),
  });
  return {
    join: (lessonId: string) => join.mutate(lessonId),
    busy: join.isPending,
    isError: join.isError,
    reset: join.reset,
    error: join.error ? t.portal.app.lesson.joinFailed : null,
  };
}
