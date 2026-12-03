import type { CourseStopPreview, CourseStopResult, ProfileCourseView } from '@ab/shared';
import { MON_19, maryam, noAvailability, slot, SUN_17, THU_18 } from '@/booking/testing/fixtures';
import { ApiError } from '@ab/mobile-kit';
import { runningCourse } from '@/sales-course/testing/change-test-setup';

// The student profile's course actions as the API answers them (tests only).

const STUDENT = '1b000000-0000-4000-8000-000000000001';
export const SUB = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
export const BASE = '/students/s1';

export const stopPreview = (over: Partial<CourseStopPreview> = {}): CourseStopPreview => ({
  subscriptionId: SUB,
  futureLessons: 3,
  activeRules: 1,
  paid: 300,
  currency: 'SAR',
  // 300 SAR / 8 lessons, 3 attended at 100 % → 300 − 3 × 37.5 = 187.5.
  refund: {
    ...{ paid: 300, perLesson: 37.5, attended: 3 },
    ...{ ratePercent: 100, charged: 112.5, refund: 187.5 },
  },
  refundUnavailable: false,
  owe: { charged: 112.5, price: 300 },
  stopped: null,
  ...over,
});

/** A stop's answer: three lessons cancelled, one rule ended, no refund unless given. */
export const stopResult = (over: Partial<CourseStopResult> = {}): CourseStopResult => ({
  subscriptionId: SUB,
  cancelledLessons: 3,
  endedRules: 1,
  studentStatus: 'churned',
  stoppedAt: '2026-11-27T10:00:00.000Z',
  refund: null,
  ...over,
});

const moveView = (): ProfileCourseView => ({
  student: { id: STUDENT, name: 'ريم', code: 'AB-0101', tz: 'Asia/Riyadh' },
  course: { ...runningCourse, subscriptionId: SUB },
  nextLesson: null,
});

/** GET answers: the stop preview, the course to change, the teachers and their free slots. */
export function serve(preview: CourseStopPreview = stopPreview()) {
  return async (path: string): Promise<unknown> => {
    if (path.startsWith(`${BASE}/course-stop`)) return preview;
    if (path.startsWith(`${BASE}/course-teacher/teachers`)) return [maryam, noAvailability];
    if (/\/course-(times|teacher)\/change/.test(path)) return moveView();
    if (path.includes('/booking/slots')) {
      return {
        teacher_tz: 'Africa/Cairo',
        step_min: 45,
        slots: [SUN_17, THU_18, MON_19].map((s) => slot(s)),
      };
    }
    throw new ApiError(404);
  };
}
