import type { CourseSubscription } from '@ab/shared';
import { aCourseSubscription } from '@ab/shared/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import type { BalanceRepo, StartBack } from '@/modules/finance/subscriptions';
import { bookingRequest, IDS, leadRequest, NOW } from '@/modules/teaching/booking/booking.fakes';
import { BookingCourse } from '@/modules/teaching/booking/plan/booking-course';
import type { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import type { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';

// The admin books the course OF a paid package (subscriptionId): no invoice, it ends on the
// package's last lesson. bookingRequest: Sundays 17:00 Riyadh from Thu 1 Oct 2026 (NOW).

const SUB = aCourseSubscription().build();
const tied = (over: Record<string, unknown> = {}) =>
  bookingRequest({ studentIds: [IDS.s1], invoice: undefined, subscriptionId: SUB.id, ...over });

interface Setup {
  sub?: CourseSubscription | null;
  remaining?: number;
  status?: string | null;
}

function setup({ sub = SUB, remaining = 8, status = 'active' }: Setup = {}) {
  const courses = {
    subscription: vi.fn().mockResolvedValue(sub),
    hasCourse: vi.fn().mockResolvedValue(false),
    rules: vi.fn().mockResolvedValue([]),
  };
  const balance = { forSubscriptions: vi.fn(async () => new Map([[SUB.id, { remaining }]])) };
  const start = { back: vi.fn().mockResolvedValue({}), recorded: vi.fn() };
  const drafts = {
    status: vi.fn().mockResolvedValue(status),
    get: vi.fn().mockResolvedValue(null),
  };
  const course = new BookingCourse(
    courses as unknown as SalesCourseRepo,
    balance as unknown as BalanceRepo,
    start as unknown as StartBack,
    drafts as unknown as CourseDraftRepo,
  );
  return { course, courses, drafts };
}

const codeOf = async (run: Promise<unknown>) => errorCode(await run.catch((e: unknown) => e));

describe('BookingCourse.options: the course of the package the admin names', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('waives the invoice, ends on its last lesson and labels the package, credited to no one', async () => {
    const { course, courses } = setup();
    const course8 = { package: '8', subscriptionId: SUB.id, follows: null, by: 'admin' };
    const opts = await course.options(tied());
    expect(opts).toEqual({ invoiceWaived: true, endsOn: '2026-11-22', course: course8 });
    expect(courses.subscription).toHaveBeenCalledWith(IDS.s1, SUB.id);
  });

  it('the teacher of the plan the family paid for is settled, another one is not (R-OPEN-01)', async () => {
    const { course, drafts } = setup();
    drafts.get.mockResolvedValue({ request: tied() });
    expect(await course.options(tied())).toMatchObject({ isTeacherSettled: true });
    const other = await course.options(tied({ teacherId: IDS.s2 }));
    expect(other).not.toHaveProperty('isTeacherSettled');
  });

  it('one lesson left ends on the first Sunday', async () => {
    expect((await setup({ remaining: 1 }).course.options(tied()))?.endsOn).toBe('2026-10-04');
  });

  it('a custom count (no package size) and another size sent: still that package', async () => {
    const custom = aCourseSubscription().ofPackage(null, 10).build();
    const opts = await setup({ sub: custom, remaining: 10 }).course.options(tied());
    expect(opts).toMatchObject({ invoiceWaived: true, course: { package: null } });
  });

  it('409 subscription_required: not this student’s (not found) or not active', async () => {
    expect(await codeOf(setup({ sub: null }).course.options(tied()))).toBe('subscription_required');
    const unpaid = setup({ status: 'unpaid' }).course.options(tied());
    expect(await codeOf(unpaid)).toBe('subscription_required');
  });

  it('409 course_exists with a course; 409 course_finished with no lesson left', async () => {
    const booked = setup();
    booked.courses.hasCourse.mockResolvedValue(true);
    expect(await codeOf(booked.course.options(tied()))).toBe('course_exists');
    expect(await codeOf(setup({ remaining: 0 }).course.options(tied()))).toBe('course_finished');
  });

  it('a student added to another course: the same count as the assistant, 2 to book', async () => {
    const two = aCourseSubscription().toBook(2).build();
    expect((await setup({ sub: two }).course.options(tied()))?.endsOn).toBe('2026-10-11');
  });

  it('every lesson has its date on a shared course: 409 course_exists, also unnamed', async () => {
    const none = setup({ sub: aCourseSubscription().toBook(0).build() });
    expect(await codeOf(none.course.options(tied()))).toBe('course_exists');
    const unnamed = bookingRequest({ studentIds: [IDS.s1] });
    expect(await codeOf(none.course.options(unnamed))).toBe('course_exists');
  });

  it('409 course_exists over a course still running; one ending before its first day is fine', async () => {
    const running = setup();
    const old = { starts_on: '2026-09-01', ends_on: '2026-10-11', package: '8' };
    running.courses.rules.mockResolvedValue([old]);
    expect(await codeOf(running.course.options(tied()))).toBe('course_exists');
    const after = tied({ startsOn: '2026-10-12' });
    expect(await running.course.options(after)).toMatchObject({ invoiceWaived: true });
  });

  it('400 course_mismatch: another length, a trial, or two students', async () => {
    const hour = aCourseSubscription().ofMinutes(60).build();
    expect(await codeOf(setup({ sub: hour }).course.options(tied()))).toBe('course_mismatch');
    const trial = tied({ package: 'trial', kind: 'trial' });
    expect(await codeOf(setup().course.options(trial))).toBe('course_mismatch');
    const two = tied({ studentIds: [IDS.s1, IDS.s2] });
    expect(await codeOf(setup().course.options(two))).toBe('course_mismatch');
  });

  it('the assistant’s options still win; without subscriptionId nothing is waived', async () => {
    const { course } = setup();
    const given = { invoiceWaived: true, endsOn: '2026-10-25' };
    expect(await course.options(tied(), given)).toBe(given);
    const plain = await course.options(bookingRequest({ studentIds: [IDS.s1] }));
    expect(plain).not.toHaveProperty('invoiceWaived');
    expect(await course.options(leadRequest({ subscriptionId: SUB.id }))).toBeUndefined();
  });
});
