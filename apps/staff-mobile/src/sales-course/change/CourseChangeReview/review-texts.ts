import type { BookedCourse } from '@ab/shared';
import { t, whenText } from '@ab/mobile-kit';
import type { ViewerClock } from '@/core/lib/clock';
import type { ChangeBody } from '@/sales-course/change/change-calls.types';
import { daysText, requestDays } from '@/sales-course/lib/course-days';

const texts = t.booking.courseChange;

/** The course's days now, and once picked, its new days and first new lesson. */
export function reviewTexts(course: BookedCourse, body: ChangeBody | null, viewer: ViewerClock) {
  const days = (list: Parameters<typeof daysText>[0]) => daysText(list, course.tz, viewer);
  const current = texts.currentDays.replace('{days}', days(course.days));
  if (!body) return { current, next: undefined, first: undefined };
  return {
    current,
    next: texts.newDays.replace('{days}', days(requestDays(body))),
    first: texts.firstNew.replace('{when}', whenText(body.startsAt, course.tz, viewer)),
  };
}
