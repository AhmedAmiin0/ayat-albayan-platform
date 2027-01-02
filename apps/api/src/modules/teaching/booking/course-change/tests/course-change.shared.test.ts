import { courseChangeCheckSchema } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import {
  ADMIN,
  BODY,
  S1,
  setup,
  SUB_ID,
} from '@/modules/teaching/booking/course-change/tests/course-change.fakes';

// The own course of a student who also stands on another student's course (R-SCH-13).
// Every package holds 8 lessons.

const lesson = (id: string, status: string) => ({
  ...{ id, status, rule_id: 'ra', local_date: null },
  ...{ chargeable: true, makeup: false, instant: false },
});
const open = (n: number) => Array.from({ length: n }, (_, i) => lesson(`l${i}`, 'scheduled'));

/** `own`: the lessons of the course itself, every open one moves; `toBook`: without a date. */
function course(own: ReturnType<typeof lesson>[], toBook: number | null) {
  const t = setup();
  t.lessons.ofCourse.mockResolvedValue(own);
  t.lessons.openFrom.mockResolvedValue(own.filter((l) => l.status === 'scheduled'));
  t.lessons.toBook.mockResolvedValue(toBook);
  const check = () => t.service.check(courseChangeCheckSchema.parse(BODY), ADMIN);
  return { ...t, check };
}

describe('CourseChange: lessons on another student’s course have their date already', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('2 shared, 6 of their own that move: 6 on the new days, not 8', async () => {
    const t = course(open(6), 0);
    expect((await t.check()).remaining).toBe(6);
    expect(t.lessons.toBook).toHaveBeenCalledWith({ studentId: S1, subscriptionId: SUB_ID });
  });

  it('2 shared, 1 held, 1 that moves, 4 without a date: 5', async () => {
    const own = [lesson('c1', 'completed'), lesson('l9', 'scheduled')];
    expect((await course(own, 4).check()).remaining).toBe(5);
  });

  it('the old days still to generate before the change are not booked twice', async () => {
    const t = course(open(2), 4);
    t.lessons.held.mockResolvedValue(new Set());
    expect((await t.check()).remaining).toBe(4);
  });

  it('never above the package: an earlier package pays for the shared lessons', async () => {
    expect((await course(open(8), 6).check()).remaining).toBe(8);
  });

  it('every lesson has its date and none moves: 409 course_finished', async () => {
    const failed = course([lesson('c1', 'completed')], 0)
      .check()
      .catch((e: unknown) => errorCode(e));
    expect(await failed).toBe('course_finished');
  });

  it('a student on no other course: the package, as before', async () => {
    expect((await course(open(6), null).check()).remaining).toBe(8);
  });
});
