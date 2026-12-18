import { screen } from '@testing-library/react-native';
import { dropDay, pickDay } from '@/booking/testing/course-days';
import { t } from '@ab/mobile-kit';
import { fakeCourseApi, pressEnabled } from '@/sales-course/testing/course-test-utils';
import { bookedCourse, courseView, SUB_ID } from '@/sales-course/testing/fixtures';

export const TZ = 'Asia/Riyadh';
/** Thursday 1 Oct 2026, 03:00 Riyadh: «now» in these tests. */
export const NOW = new Date('2026-10-01T00:00:00Z');
/** The course's own days from NOW: today (Thursday) 18:00 and Sunday 4 Oct 17:00 (Riyadh). */
export const THU_1 = '2026-10-01T15:00:00.000Z';
export const SUN_4 = '2026-10-04T14:00:00.000Z';

export const runningCourse = bookedCourse({ subscriptionId: SUB_ID, endsOn: '2026-10-29' });

const runningView = () => courseView({ blocked: 'course_exists', current: runningCourse });

/** GET answers: course_exists with the running course; her teachers and their weekly times. */
export const changeApi = (view = runningView()) => fakeCourseApi(view);

/** A day's row as the picker names it: the weekday at its course-zone time (24 h). */
export const dayRow = (weekday: number, time: string): string => {
  const weekdays: Record<string, string> = t.enums.weekday;
  return t.booking.dayAt.replace('{day}', weekdays[String(weekday)] ?? '').replace('{time}', time);
};

/** Sunday dropped, Monday 19:00 picked, then «التالي» once the times are read. */
export async function changeSundayToMonday() {
  await screen.findByRole('checkbox', { name: t.enums.weekday['0'], checked: true });
  await dropDay(0);
  await pickDay(1, '19:00');
  await pressEnabled(t.booking.next);
}

export const changeBody = {
  subscriptionId: SUB_ID,
  byday: [1, 4],
  startTimeLocal: '18:00',
  startsOn: '2026-10-01',
  startsAt: THU_1,
  dayTimes: [{ weekday: 1, startTimeLocal: '19:00' }],
};
