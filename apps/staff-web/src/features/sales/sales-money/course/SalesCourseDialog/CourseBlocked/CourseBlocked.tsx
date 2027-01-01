import { t } from '@ab/web-kit';
import type { CourseBlockedProps } from './CourseBlocked.types';

/** Why the course cannot be booked here; staff who book are told where to act instead. */
export function CourseBlocked({ view, mode }: CourseBlockedProps) {
  const admin = { ...t.booking.courseBlocked, ...t.booking.courseBlockedAdmin };
  const texts = mode === 'admin' ? admin : t.booking.courseBlocked;
  return (
    <p role="status" className="rounded-md bg-sunk px-3.5 py-2.5 text-sm">
      {texts[view.blocked ?? 'subscription_required']}
    </p>
  );
}
