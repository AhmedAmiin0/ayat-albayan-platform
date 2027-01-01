import type { CourseSubscription } from '@ab/shared';
import { aCourseSubscription } from '@ab/shared/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, errorCode } from '@/common/http/errors';
import type { BalanceRepo, StartBack } from '@/modules/finance/subscriptions';
import { bookingRequest, IDS, leadRequest, NOW } from '@/modules/teaching/booking/booking.fakes';
import { BookingCourse } from '@/modules/teaching/booking/plan/booking-course';
import type { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import type { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';

// docs/75 call 2: only the admin's package tied to the student's subscription ends on lesson N.
// bookingRequest: Sundays 17:00 Riyadh from Thu 1 Oct 2026 (NOW), package 8; first lesson Sun 4.

const SUB = aCourseSubscription().build();
const ADMIN = { package: '8', subscriptionId: SUB.id, follows: null, by: 'admin' };
const one = (over: Record<string, unknown> = {}) =>
  bookingRequest({ studentIds: [IDS.s1], ...over });
const rule = (starts_on: string, ends_on: string | null) => ({ starts_on, ends_on, package: '8' });

function setup(sub: CourseSubscription | null = SUB, remaining = 8) {
  const courses = {
    subscription: vi.fn().mockResolvedValue(sub),
    hasCourse: vi.fn().mockResolvedValue(false),
    rules: vi.fn().mockResolvedValue([]),
  };
  const balance = {
    forSubscriptions: vi.fn(async () => new Map([[SUB.id, { remaining }]])),
  };
  const start = { back: vi.fn().mockResolvedValue({}), recorded: vi.fn() };
  const course = new BookingCourse(
    courses as unknown as SalesCourseRepo,
    balance as unknown as BalanceRepo,
    start as unknown as StartBack,
    {} as CourseDraftRepo,
  );
  return { course, courses, balance, start };
}

describe('BookingCourse.options: the admin package’s course', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('her free subscription’s package: tied, the admin’s audit, ends on the 8th Sunday', async () => {
    const { course, courses, start } = setup();
    expect(await course.options(one())).toEqual({ endsOn: '2026-11-22', course: ADMIN });
    expect(courses.hasCourse).toHaveBeenCalledWith(SUB.id);
    expect(start.back).toHaveBeenCalledWith(SUB, '2026-10-04');
  });

  it('N is what the balance leaves of it: 6 remaining end on the 6th Sunday', async () => {
    expect((await setup(SUB, 6).course.options(one()))?.endsOn).toBe('2026-11-08');
  });

  it('untied stays open-ended: two students, other length or size, a course, none left', async () => {
    const two = setup();
    expect(await two.course.options(bookingRequest())).toBeUndefined();
    expect(two.courses.subscription).not.toHaveBeenCalled();
    const minutes = aCourseSubscription().ofMinutes(60).build();
    expect(await setup(minutes).course.options(one())).toBeUndefined();
    const twelve = aCourseSubscription().ofPackage('12', 12).build();
    expect(await setup(twelve).course.options(one())).toBeUndefined();
    const booked = setup();
    booked.courses.hasCourse.mockResolvedValue(true);
    expect(await booked.course.options(one())).toBeUndefined();
    expect(await setup(SUB, 0).course.options(one())).toBeUndefined();
    expect(await setup(null).course.options(one())).toBeUndefined();
    expect(booked.start.back).not.toHaveBeenCalled();
  });

  it('409 course_exists while another weekly course runs on its days; one ended before: tied', async () => {
    const running = setup();
    running.courses.rules.mockResolvedValue([rule('2026-09-01', '2026-10-11')]);
    const refused = await running.course.options(one()).catch((e: unknown) => e);
    expect(errorCode(refused)).toBe('course_exists');
    const ended = setup();
    ended.courses.rules.mockResolvedValue([rule('2026-08-01', '2026-09-27')]);
    expect(await ended.course.options(one())).toMatchObject({ course: ADMIN });
  });

  it('the start moves back to the first lesson’s day, or 400 once a lesson counted', async () => {
    const later = aCourseSubscription().startingOn('2026-10-10').build();
    const back = setup(later);
    const startsBack = { from: '2026-10-10', to: '2026-10-04' };
    back.start.back.mockResolvedValue({ startsBack });
    expect(await back.course.options(one())).toMatchObject({ startsBack });
    expect(back.start.back).toHaveBeenCalledWith(later, '2026-10-04');
    const fixed = setup(later);
    fixed.start.back.mockRejectedValue(badRequest('starts_before_subscription'));
    const refused = await fixed.course.options(one()).catch((e: unknown) => e);
    expect(errorCode(refused)).toBe('starts_before_subscription');
  });

  it('the caller’s options win (the assistant’s course), and a trial has no course', async () => {
    const { course, courses } = setup();
    const given = { invoiceWaived: true, endsOn: '2026-10-25' };
    expect(await course.options(one(), given)).toBe(given);
    expect(await course.options(leadRequest())).toBeUndefined();
    expect(courses.subscription).not.toHaveBeenCalled();
  });
});
