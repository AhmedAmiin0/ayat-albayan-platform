import type { CourseSubscription } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, errorCode } from '@/common/http/errors';
import type { StartBack } from '@/modules/finance/subscriptions';
import { bookingRequest, IDS, leadRequest, NOW } from '@/modules/teaching/booking/booking.fakes';
import { BookingCourse } from '@/modules/teaching/booking/plan/booking-course';
import type { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';

// docs/75 call 2: the admin's package ends on its N-th lesson; call 1: its start moves back.
// bookingRequest: Sundays 17:00 Riyadh from Thu 1 Oct 2026 (NOW), package 8.

const SUB_ID = 'e1000000-0000-4000-8000-000000000001';
const SUB: CourseSubscription = {
  id: SUB_ID,
  package: '8',
  duration: 45,
  lessons_total: 8,
  lessons_used_before: 0,
  starts_on: '2026-10-01',
};
const ADMIN = { package: '8', subscriptionId: SUB_ID, follows: null, by: 'admin' };
const one = (over: Record<string, unknown> = {}) =>
  bookingRequest({ studentIds: [IDS.s1], ...over });

function setup(sub: CourseSubscription | null = SUB) {
  const courses = {
    subscription: vi.fn().mockResolvedValue(sub),
    subscriptionBooked: vi.fn().mockResolvedValue(false),
  };
  const start = { back: vi.fn().mockResolvedValue({}), move: vi.fn() };
  const course = new BookingCourse(
    courses as unknown as SalesCourseRepo,
    start as unknown as StartBack,
  );
  return { course, courses, start };
}

describe('BookingCourse.options: the admin package’s course', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('her subscription’s package: tied, the admin’s audit, ends on the 8th Sunday', async () => {
    const { course, courses, start } = setup();
    expect(await course.options(one())).toEqual({ endsOn: '2026-11-22', course: ADMIN });
    expect(courses.subscription).toHaveBeenCalledWith(IDS.s1);
    expect(courses.subscriptionBooked).toHaveBeenCalledWith(SUB_ID);
    expect(start.back).toHaveBeenCalledWith(SUB, '2026-10-01');
  });

  it('N is what is left of it: 2 used before the platform end on the 6th Sunday', async () => {
    const { course } = setup({ ...SUB, lessons_used_before: 2 });
    expect((await course.options(one()))?.endsOn).toBe('2026-11-08');
  });

  it('untied, capped at the package size: two students, other length or size, booked', async () => {
    const capped = { endsOn: '2026-11-22' };
    const two = setup();
    expect(await two.course.options(bookingRequest())).toEqual(capped);
    expect(two.courses.subscription).not.toHaveBeenCalled();
    expect(await setup({ ...SUB, duration: 60 }).course.options(one())).toEqual(capped);
    expect(await setup({ ...SUB, package: '12' }).course.options(one())).toEqual(capped);
    const booked = setup();
    booked.courses.subscriptionBooked.mockResolvedValue(true);
    expect(await booked.course.options(one())).toEqual(capped);
    expect(await setup(null).course.options(one())).toEqual(capped);
    expect(booked.start.back).not.toHaveBeenCalled();
  });

  it('a 12-lesson package with no subscription of its size ends on the 12th Sunday', async () => {
    const twelve = await setup(null).course.options(one({ package: '12' }));
    expect(twelve).toEqual({ endsOn: '2026-12-20' });
  });

  it('the start moves back to an earlier first lesson, or 400 once a lesson counted', async () => {
    const back = setup({ ...SUB, starts_on: '2026-10-10' });
    back.start.back.mockResolvedValue({ startsBack: '2026-10-01' });
    expect(await back.course.options(one())).toMatchObject({ startsBack: '2026-10-01' });
    const fixed = setup({ ...SUB, starts_on: '2026-10-10' });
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

describe('BookingCourse.startBack: the move before the write', () => {
  it('only a tied course with a day to move back to', async () => {
    const { course, start } = setup();
    const tied = { course: { package: null, subscriptionId: SUB_ID }, startsBack: '2026-10-01' };
    await course.startBack(tied, 'a1');
    expect(start.move).toHaveBeenCalledWith({ id: SUB_ID, to: '2026-10-01', actorId: 'a1' });
    await course.startBack(undefined, 'a1');
    await course.startBack({ startsBack: '2026-10-01' }, 'a1');
    await course.startBack({ course: tied.course }, 'a1');
    expect(start.move).toHaveBeenCalledTimes(1);
  });
});
