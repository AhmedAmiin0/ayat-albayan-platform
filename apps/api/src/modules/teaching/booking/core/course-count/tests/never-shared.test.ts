import { courseLessonCount } from '@ab/shared';
import { aCourseSubscription } from '@ab/shared/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { BalanceRepo, StartBack } from '@/modules/finance/subscriptions';
import { bookingRequest, IDS, NOW } from '@/modules/teaching/booking/booking.fakes';
import { BookingCourse } from '@/modules/teaching/booking/plan/booking-course';
import type { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';

// A student who was never on another student's course: every count stays the package's own.
const PACKAGE = aCourseSubscription().build();
const IMPORTED = aCourseSubscription().usedBefore(1).build();
const OLD = { ...PACKAGE, id: 'old', rules: [{ id: 'r-old' }] };
const CASES = [
  ['a new package', [{ ...PACKAGE, rules: [] }], { left: 8, count: 8, ends: '2026-11-22' }],
  ['one used before', [{ ...IMPORTED, rules: [] }], { left: 7, count: 7, ends: '2026-11-15' }],
  [
    'a renewal bought early',
    [{ ...PACKAGE, rules: [] }, OLD],
    { left: 8, count: 8, ends: '2026-11-22' },
  ],
] as const;

const world = (packages: readonly object[]) =>
  fakeDb({
    subscriptions: [{ data: packages }],
    schedule_rule_students: [{ data: [] }, { data: [] }],
    lesson_students: [{ data: [] }],
    'rpc:course_rules_of': [{ data: [] }],
  });

function admin(db: ReturnType<typeof world>['db'], remaining: number) {
  const balances = { forSubscriptions: async () => new Map([[PACKAGE.id, { remaining }]]) };
  const start = { back: async () => ({}) };
  return new BookingCourse(
    new SalesCourseRepo(db),
    balances as unknown as BalanceRepo,
    start as unknown as StartBack,
    {} as CourseDraftRepo,
  );
}

beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('never on a shared course', () => {
  it.each(CASES)(
    '%s: the assistant and both wizards count as before',
    async (_, packages, want) => {
      const t = world(packages);
      const sub = await new SalesCourseRepo(t.db).subscription('s1');
      expect(sub).not.toHaveProperty('lessons_to_book');
      expect(sub && courseLessonCount(sub)).toBe(want.count);
      expect(t.trips).not.toContain('v_subscription_balance');
    },
  );

  it.each(CASES)('%s: the admin books what the balance leaves', async (_, packages, want) => {
    const course = admin(world(packages).db, want.left);
    const opts = await course.options(bookingRequest({ studentIds: [IDS.s1] }));
    expect(opts?.endsOn).toBe(want.ends);
  });

  it('a package with its own course: the same number, and still a package with a course', async () => {
    const booked = [{ ...PACKAGE, rules: [{ id: 'r1' }] }];
    const sub = await new SalesCourseRepo(world(booked).db).subscription('s1');
    expect(sub).toEqual(PACKAGE);
  });
});
