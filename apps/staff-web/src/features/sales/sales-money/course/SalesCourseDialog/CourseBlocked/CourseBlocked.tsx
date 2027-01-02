import { blockedText } from './course-blocked.helpers';
import type { CourseBlockedProps } from './CourseBlocked.types';

/** Why the course cannot be booked here. */
export function CourseBlocked(props: CourseBlockedProps) {
  return (
    <p role="status" className="rounded-md bg-sunk px-3.5 py-2.5 text-sm">
      {blockedText(props)}
    </p>
  );
}
