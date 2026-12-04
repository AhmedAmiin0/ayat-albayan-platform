import { bookFailure, isCodedRefusal } from '@/booking';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import type { CourseViewState } from '@/sales-course/hooks/use-course-view';
import { failureView } from '@/sales-course/screens/CourseScreen/course-screen.helpers';

export function useCourseStatus(course: CourseViewState['course']) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const failure = course.isError
    ? failureView(bookFailure(course.error, cycle, tz), isCodedRefusal(course.error))
    : null;
  return { failure, retry: () => void course.refetch() };
}
