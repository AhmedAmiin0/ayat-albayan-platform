import { lastHeldLessonId, nextLesson, prepareCard } from '@ab/client-core';
import type { PortalLessons } from '@ab/shared';
import { useNow } from '@ab/mobile-kit';
import { useChildHistory } from '@/portal';

export function useUpcoming(lessons: PortalLessons, studentId: string) {
  const now = useNow();
  const next = nextLesson(lessons.lessons, now);
  const previous = lastHeldLessonId(useChildHistory(studentId, 'attended').data?.pages);
  return { now, next, previous, reported: prepareCard(lessons) !== null };
}
