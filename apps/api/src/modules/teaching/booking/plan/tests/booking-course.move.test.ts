import { describe, expect, it, vi } from 'vitest';
import type { BalanceRepo, StartBack } from '@/modules/finance/subscriptions';
import { IDS } from '@/modules/teaching/booking/booking.fakes';
import { BookingCourse } from '@/modules/teaching/booking/plan/booking-course';
import type { Prepared } from '@/modules/teaching/booking/plan/booking.planner';
import type { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import type { SalesCourseRepo } from '@/modules/teaching/booking/sales/course/sales-course.repo';

// docs/75 call 1: create_booking moves the start in its own transaction (migration
// 20261219000700); only the follow-ups run after the commit.

const SUB_ID = 'e1000000-0000-4000-8000-000000000001';
const ACTOR = 'a0000000-0000-4000-8000-000000000001';
const BACK = { from: '2026-10-10', to: '2026-10-04' };
const COURSE = { package: '8' as const, subscriptionId: SUB_ID };
const prepared = () =>
  ({
    payload: { rule: { tz: 'Africa/Cairo' }, student_ids: [IDS.s1] },
    conflicts: [],
  }) as unknown as Prepared;

function setup() {
  const start = { back: vi.fn(), recorded: vi.fn() };
  const course = new BookingCourse(
    {} as SalesCourseRepo,
    {} as BalanceRepo,
    start as unknown as StartBack,
    {} as CourseDraftRepo,
  );
  return { course, start };
}

describe('BookingCourse.moving: the starts_back create_booking reads', () => {
  it('a course with a day to move back to: its package, both days and the rule’s zone', () => {
    const moving = setup().course.moving(prepared(), { course: COURSE, startsBack: BACK });
    const row = { subscription_id: SUB_ID, ...BACK, tz: 'Africa/Cairo' };
    expect(moving.payload).toMatchObject({ starts_back: row, student_ids: [IDS.s1] });
  });

  it('nothing to move, or no course to move it on: the payload as it was', () => {
    const { course } = setup();
    const same = prepared();
    expect(course.moving(same, undefined)).toBe(same);
    expect(course.moving(same, { course: COURSE })).toBe(same);
    expect(course.moving(same, { startsBack: BACK })).toBe(same);
  });
});

describe('BookingCourse.moved: after the commit', () => {
  it('a moved start: the package’s follow-ups for its student and the actor', async () => {
    const { course, start } = setup();
    await course.moved(course.moving(prepared(), { course: COURSE, startsBack: BACK }), ACTOR);
    const done = { subscriptionId: SUB_ID, studentId: IDS.s1, actorId: ACTOR };
    expect(start.recorded).toHaveBeenCalledWith(done);
  });

  it('nothing moved: nothing runs', async () => {
    const { course, start } = setup();
    await course.moved(prepared(), ACTOR);
    expect(start.recorded).not.toHaveBeenCalled();
  });
});
