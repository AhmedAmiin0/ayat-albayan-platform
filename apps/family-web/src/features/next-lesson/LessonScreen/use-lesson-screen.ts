import { lastHeldLessonId } from '@ab/client-core';
import { useInfiniteQuery } from '@tanstack/react-query';
import { portalHistoryQuery } from '@ab/web-kit';
import { useNextLesson } from '@/features/next-lesson/use-next-lesson';

export function useLessonScreen(studentId: string) {
  const { next, now, lessons } = useNextLesson(studentId);
  const attended = useInfiniteQuery(portalHistoryQuery({ studentId, status: 'attended' }));
  const previous = lastHeldLessonId(attended.data?.pages);
  return { next, now, previous, prepare: lessons.data?.prepare ?? null };
}
