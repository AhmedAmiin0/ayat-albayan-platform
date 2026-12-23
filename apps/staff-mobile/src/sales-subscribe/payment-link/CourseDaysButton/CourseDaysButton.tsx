import { Button, t } from '@ab/mobile-kit';
import type { CourseDaysButtonProps } from './CourseDaysButton.types';
import { useCourseDaysButton } from './use-course-days-button';

/** Picks the weekly days while the link waits to be paid. */
export function CourseDaysButton(props: CourseDaysButtonProps) {
  const days = useCourseDaysButton(props);
  if (!days.shown) return null;
  return <Button variant="secondary" label={t.courseDraft.pick} onPress={days.open} />;
}
