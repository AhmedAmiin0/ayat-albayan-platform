import { changeLessonsLeft } from '@ab/client-core';
import type { BookedCourse, CourseChangeView, PrefilledPick } from '@ab/shared';
import type {
  CourseDaysFrame,
  CoursePlan,
  WeeklyAsk,
} from '@/features/teaching/booking/steps/slots/CourseDaysPicker';

// Change days on the course days picker (docs/75): its own lessons never clash with the new days.

type FrameCourse = Pick<
  BookedCourse,
  'tz' | 'lessonsTotal' | 'perWeek' | 'days' | 'startsOn' | 'endsOn' | 'opensOn'
>;

/**
 * The lessons left from the picks (changeLessonsLeft) and its days a week; the course's first
 * day's time opens its part of the day.
 */
export const changeFrame = (
  course: FrameCourse,
  at: { picks: readonly string[]; now: string },
): CourseDaysFrame => ({
  tz: course.tz,
  lessonsTotal: changeLessonsLeft(course, at),
  perWeek: course.perWeek,
  usual: course.days[0]?.startTimeLocal ?? null,
});

export const changeAsk = ({ course, student }: CourseChangeView): WeeklyAsk => ({
  teacherId: course.teacherId,
  durationMin: course.durationMin,
  studentIds: [student.id],
  excludeCourse: course.subscriptionId,
});

/** The form's first plan: the course's own days (currentPicks). */
export const planFrom = (prefilled: readonly PrefilledPick[]): CoursePlan => ({
  picks: prefilled.map((p) => p.at),
  prefilled: [...prefilled],
});
