import { bookingRequestSchema } from '@ab/shared';
import { aCourseSubscription } from '@ab/shared/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import type { StartBack } from '@/modules/finance/subscriptions';
import { aManForAGirl } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import type { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';
import { SalesCourse } from '@/modules/teaching/booking/sales/course/sales-course.service';
import { CourseViews } from '@/modules/teaching/booking/sales/course/sales-course.view';

const S1 = 'c0000000-0000-4000-8000-000000000001';
const TEACHER = 'a0000000-0000-4000-8000-000000000001';
const STUDENT = {
  ...{ id: S1, code: 'AB-0001', name: 'سهيلة', tz: 'Asia/Riyadh', program: 'quran' },
  ...{ teacher_gender_pref: null, teacher_id: null },
};
// Sundays and Tuesdays from Sunday 18 October 2026.
const REQUEST = bookingRequestSchema.parse({
  ...{ teacherId: TEACHER, byday: [0, 2], startTimeLocal: '17:00', tz: 'Asia/Riyadh' },
  ...{ durationMin: 45, startsOn: '2026-10-18', package: '8', studentIds: [S1] },
});

function setup(lessons: number) {
  const queries = {
    student: async () => STUDENT,
    subscription: async () => aCourseSubscription().toBook(lessons).build(),
    rules: async () => [],
    courseRules: async () => [],
    subscriptionBooked: async () => false,
  } as unknown as SalesCourseRepo;
  const packages = { held: async () => false, get: async () => null, status: async () => 'active' };
  const drafts = packages as unknown as CourseDraftRepo;
  const start = { back: async () => ({}) } as unknown as StartBack;
  const course = new SalesCourse(queries, drafts, start, aManForAGirl(TEACHER, [S1]));
  return { course, views: new CourseViews(queries, drafts) };
}

describe('the assistant’s course of a student added to another one (R-SCH-13)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('books and shows only the lessons without a date', async () => {
    const { course, views } = setup(2);
    expect((await course.options(REQUEST)).endsOn).toBe('2026-10-20');
    const view = { blocked: null, subscription: { lessons_to_book: 2 } };
    expect(await views.adminView(S1)).toMatchObject(view);
    expect(await views.view(S1)).toMatchObject(view);
  });

  it('every lesson has its date: nothing to book, for the assistant and the admin', async () => {
    const { course, views } = setup(0);
    const refused = await course.options(REQUEST).catch((e: unknown) => e);
    expect(errorCode(refused)).toBe('course_exists');
    expect((await views.view(S1)).blocked).toBe('course_exists');
    expect((await views.adminView(S1)).blocked).toBe('course_exists');
  });
});
