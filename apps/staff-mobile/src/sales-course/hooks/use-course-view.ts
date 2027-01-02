import type { RouteOwner } from '@ab/catalog';
import type { CourseObstacle, SalesCourseView } from '@ab/shared';
import { useState } from 'react';
import { courseBlock } from '@/sales-course/lib/course-body';
import { useCourseRead } from './course-queries';

export interface CourseViewState {
  course: ReturnType<typeof useCourseRead>;
  /** The bookable view the wizard runs on, latched; else the latest read. */
  view: SalesCourseView | undefined;
  block: CourseObstacle | null;
}

/** The first fresh bookable view is latched so a later course_exists read cannot replace it. */
export function useCourseView(studentId: string, mode: RouteOwner): CourseViewState {
  const course = useCourseRead(studentId, mode);
  const [latched, setLatched] = useState<SalesCourseView | null>(null);
  const read = course.data;
  const fresh = course.isFetchedAfterMount && !course.isFetching;
  const mine = latched?.student.id === studentId ? latched : null;
  // Derived state, set while rendering (React's pattern for state kept from an earlier read).
  if (!mine && fresh && read && !courseBlock(read, mode)) setLatched(read);
  const view = mine ?? read;
  return { course, view, block: view ? courseBlock(view, mode) : null };
}
