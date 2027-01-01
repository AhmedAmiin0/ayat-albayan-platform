import { answersLessons, portalViewer, readsOwn } from '@ab/client-core';
import { useWeek } from '@/features/schedule/use-week';
import type { SchedulePageProps } from './SchedulePage.types';

export function useSchedulePage({ student, kind }: Pick<SchedulePageProps, 'student' | 'kind'>) {
  const week = useWeek(student);
  const viewer = portalViewer(kind, student);
  const own = readsOwn(viewer);
  const guardian = answersLessons(viewer);
  return { week, own, guardian };
}
