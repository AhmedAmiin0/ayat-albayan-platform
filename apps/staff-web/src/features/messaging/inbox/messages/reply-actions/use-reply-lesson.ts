import { offPathKeys, readLessonAt } from '@ab/client-core';
import type { ReplyLesson } from '@ab/shared';
import type { LessonView } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@ab/web-kit';

/**
 * The reply's lesson as the admin's form needs it: GET /lessons?from&to (lessons.read) over the
 * minute it starts, picked by id. Not under ['lessons']: the form's own refresh would empty the
 * drawer.
 */
const readLesson = (lesson: ReplyLesson): Promise<LessonView | null> =>
  readLessonAt<LessonView>(apiFetch, { id: lesson.id, startsAt: lesson.starts_at });

export function useReplyLesson(lesson: ReplyLesson) {
  return useQuery({
    queryKey: offPathKeys.replyLesson('admin', lesson.id),
    queryFn: () => readLesson(lesson),
    staleTime: 0,
  });
}
