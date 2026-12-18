import { bookingRequestSchema, type CourseSubscription } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, errorCode } from '@/common/http/errors';
import type { SalesBookingScope } from '@/modules/teaching/booking/sales/booking/sales-booking.ownership';
import type { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';
import type { CourseRule } from '@/modules/teaching/booking/sales/course/sales-course.rules';
import type { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import { SalesCourse } from '@/modules/teaching/booking/sales/course/sales-course.service';
import type { StartBack } from '@/modules/finance/subscriptions';

/** No payment link held and no draft. */
const noDrafts = { held: async () => false, get: async () => null };

const S1 = 'c0000000-0000-4000-8000-000000000001';
const SUB1 = 'e1000000-0000-4000-8000-000000000001';
const S2 = 'c0000000-0000-4000-8000-000000000002';
const USER: AuthUser = { id: 'b1000000-0000-4000-8000-00000000000b', email: null, role: 'sales' };
const SUB: CourseSubscription = { id: SUB1, package: '8', duration: 45, lessons_total: 8, starts_on: '2026-10-10' };
const STUDENT = { id: S1, code: 'AB-0001', name: 'سهيلة', tz: 'Asia/Riyadh', program: 'quran' as const, teacher_gender_pref: null, teacher_id: null };
const BODY = {
  teacherId: 'a0000000-0000-4000-8000-000000000001',
  byday: [0, 2],
  startTimeLocal: '17:00',
  dayTimes: [{ weekday: 2, startTimeLocal: '19:30' }],
  tz: 'Asia/Riyadh',
  durationMin: 45,
  startsOn: '2026-10-18',
  package: '8',
  studentIds: [S1],
};

function setup(sub: CourseSubscription | null = SUB, rules: CourseRule[] = []) {
  const queries = {
    student: vi.fn().mockResolvedValue(STUDENT),
    subscription: vi.fn().mockResolvedValue(sub),
    rules: vi.fn().mockResolvedValue(rules),
    courseRules: vi.fn().mockResolvedValue([]),
    subscriptionBooked: vi.fn().mockResolvedValue(false),
    requested: vi.fn().mockResolvedValue(false),
  };
  const scope = { of: vi.fn().mockResolvedValue({ leadIds: [], guardianIds: [], studentIds: [S1], phones: [] }) };
  const start = { back: vi.fn().mockResolvedValue({}) };
  const course = new SalesCourse(queries as unknown as SalesCourseRepo, scope as unknown as SalesBookingScope, noDrafts as unknown as CourseDraftRepo, start as unknown as StartBack);
  return { queries, scope, course, start };
}

describe('SalesCourse.options — the course guard (R-ASST-01, R-ASST-04)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('an allowed course: no invoice, every rule ends on the 8th lesson (Sun 18 → Tue 10 Nov), the subscription’s label', async () => {
    const { course, queries } = setup();
    const course8 = { package: '8', subscriptionId: SUB1, follows: null };
    expect(await course.options(bookingRequestSchema.parse(BODY))).toEqual({ invoiceWaived: true, endsOn: '2026-11-10', course: course8 });
    expect(queries.subscriptionBooked).toHaveBeenCalledWith(SUB1);
    expect(queries.subscription).toHaveBeenCalledWith(S1, undefined);
    expect(queries.rules).toHaveBeenCalledWith(S1);
  });

  it('1 of 8 used before the platform (owner 2026-10-28): the course books 7, ending Sun 8 Nov', async () => {
    const { course } = setup({ ...SUB, lessons_used_before: 1 });
    expect((await course.options(bookingRequestSchema.parse(BODY))).endsOn).toBe('2026-11-08');
  });

  it('fewer days than the plan (AB-1120): a custom 8 on Saturday only at 10:00 runs 8 weeks', async () => {
    const custom = { ...SUB, package: null, lessons_total: 8 };
    const saturday = { ...BODY, byday: [6], startTimeLocal: '10:00', dayTimes: [] };
    const options = await setup(custom).course.options(bookingRequestSchema.parse(saturday));
    expect(options.endsOn).toBe('2026-12-12');
  });

  it('a problem is thrown with its code and status', async () => {
    const rejected = async (sub: CourseSubscription | null, rules: CourseRule[] = [], over: object = {}) => {
      const e: unknown = await setup(sub, rules).course.options(bookingRequestSchema.parse({ ...BODY, ...over })).catch((x: unknown) => x);
      return errorCode(e);
    };
    expect(await rejected(null)).toBe('subscription_required');
    expect(await rejected(SUB, [], { byday: [0, 2, 4] })).toBe('days_count_mismatch');
    expect(await rejected(SUB, [{ starts_on: '2026-09-01', ends_on: null, package: '8' }])).toBe('course_exists');
    expect(await rejected(SUB, [], { startsAt: '2026-10-18T07:00:00.000Z' })).toBe('date_in_past');
  });

  it('a first lesson before the start: it moves back to that lesson’s day, not startsOn (docs/75)', async () => {
    const { course, start } = setup({ ...SUB, starts_on: '2026-10-25' });
    const startsBack = { from: '2026-10-25', to: '2026-10-18' };
    start.back.mockResolvedValue({ startsBack });
    const options = await course.options(bookingRequestSchema.parse({ ...BODY, startsOn: '2026-10-16' }));
    expect(options).toMatchObject({ endsOn: '2026-11-10', startsBack });
    const sub = expect.objectContaining({ starts_on: '2026-10-25' });
    expect(start.back).toHaveBeenCalledWith(sub, '2026-10-18');
  });

  it('a lesson of it counted: StartBack’s 400 starts_before_subscription; on or after: none', async () => {
    const counted = setup({ ...SUB, starts_on: '2026-10-25' });
    counted.start.back.mockRejectedValue(badRequest('starts_before_subscription'));
    const refused = counted.course.options(bookingRequestSchema.parse(BODY));
    expect(errorCode(await refused.catch((x: unknown) => x))).toBe('starts_before_subscription');
    const options = await setup().course.options(bookingRequestSchema.parse(BODY));
    expect(options).not.toHaveProperty('startsBack');
  });

  it('the end counts from now: Sunday’s lesson already passed → the 8th lesson is Sun 15 Nov (m5)', async () => {
    vi.setSystemTime(new Date('2026-10-18T15:00:00Z'));
    expect((await setup().course.options(bookingRequestSchema.parse(BODY))).endsOn).toBe('2026-11-15');
  });

  it('isReplay: only a clientRequestId that already booked', async () => {
    const { course, queries } = setup();
    expect(await course.isReplay(bookingRequestSchema.parse(BODY))).toBe(false);
    queries.requested.mockResolvedValue(true);
    expect(await course.isReplay(bookingRequestSchema.parse({ ...BODY, clientRequestId: 'e0000000-0000-4000-8000-00000000000e' }))).toBe(true);
  });
});

describe('SalesCourse.view — GET /sales/booking/course', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('her student: the subscription, 2 days a week, not blocked', async () => {
    const { course } = setup();
    expect(await course.view(S1, USER)).toEqual({ student: STUDENT, subscription: SUB, perWeek: 2, blocked: null, previous: null, current: null, hold: false, draft: null });
  });

  it('a running course blocks (course_exists); no subscription → perWeek null, subscription_required', async () => {
    const running = setup(SUB, [{ starts_on: '2026-09-01', ends_on: '2026-10-18', package: '8' }]);
    expect((await running.course.view(S1, USER)).blocked).toBe('course_exists');
    const sold = setup();
    sold.queries.subscriptionBooked.mockResolvedValue(true);
    expect((await sold.course.view(S1, USER)).blocked).toBe('course_exists');
    const none = await setup(null).course.view(S1, USER);
    expect([none.perWeek, none.blocked]).toEqual([null, 'subscription_required']);
  });

  it('another assistant’s student is 403 not_your_student and nothing is read', async () => {
    const { course, queries } = setup();
    expect(errorCode(await course.view(S2, USER).catch((e: unknown) => e))).toBe('not_your_student');
    expect(queries.student).not.toHaveBeenCalled();
  });

  it('a student row the wizard cannot read is 500 response_invalid, not a broken view', async () => {
    const { course, queries } = setup();
    queries.student.mockResolvedValue({ ...STUDENT, program: 'math' });
    expect(errorCode(await course.view(S1, USER).catch((e: unknown) => e))).toBe('response_invalid');
  });
});
