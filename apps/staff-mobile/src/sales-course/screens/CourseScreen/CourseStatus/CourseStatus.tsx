import { t, AppText, EmptyState, ErrorState } from '@ab/mobile-kit';
import type { CourseStatusProps } from './CourseStatus.types';
import { useCourseStatus } from './use-course-status';

/** No wizard without a student, while loading, for a blocked course, or on a failed read. */
export function CourseStatus({ course, block, missing }: CourseStatusProps) {
  const { failure, retry } = useCourseStatus(course);
  if (missing) return <EmptyState title={t.common.notFound} />;
  if (failure?.refusal) return <EmptyState title={failure.text} />;
  if (failure) return <ErrorState message={failure.text} onRetry={retry} />;
  if (block) return <EmptyState title={t.booking.courseBlocked[block]} />;
  return course.isPending ? <AppText>{t.common.loading}</AppText> : null;
}
