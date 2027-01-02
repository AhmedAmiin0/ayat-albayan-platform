import { courseChangeCheckSchema } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import {
  ADMIN,
  BODY,
  setup,
  SUB_ID,
} from '@/modules/teaching/booking/course-change/tests/course-change.fakes';

// The own course of a student who also stands on another student's course (R-SCH-13). Package of 8.

const lesson = (id: string, status: string) => ({
  ...{ id, status, rule_id: 'ra', local_date: null },
  ...{ chargeable: true, makeup: false, instant: false },
});
const run = (status: string, n: number) =>
  Array.from({ length: n }, (_, i) => lesson(`${status}${i}`, status));

interface Course {
  /** Lessons of the package on the other course, held or ahead. */
  elsewhere: number;
  held?: number;
  /** Open lessons, which all move. */
  open?: number;
  cancelled?: number;
}

function course({ elsewhere, held = 0, open = 0, cancelled = 0 }: Course) {
  const t = setup();
  const moving = run('scheduled', open);
  const settled = [...run('completed', held), ...run('cancelled_by_teacher', cancelled)];
  t.lessons.ofCourse.mockResolvedValue([...settled, ...moving]);
  t.lessons.openFrom.mockResolvedValue(moving);
  t.lessons.elsewhere.mockResolvedValue(elsewhere);
  const check = () => t.service.check(courseChangeCheckSchema.parse(BODY), ADMIN);
  return { ...t, check };
}

describe('CourseChange: lessons on another student’s course stay where they are', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it.each([
    ['the shared lessons came first', { elsewhere: 2, open: 6 }, 6],
    ['the own course was full before them', { elsewhere: 2, open: 8 }, 6],
    ['some were held', { elsewhere: 2, held: 3, open: 5 }, 3],
    ['one was cancelled by the teacher', { elsewhere: 2, open: 7, cancelled: 1 }, 6],
    ['some have no date yet', { elsewhere: 2, held: 1, open: 1 }, 5],
    ['none is on another course', { elsewhere: 0, open: 6 }, 8],
  ])('%s', async (_, of, remaining) => {
    expect((await course(of).check()).remaining).toBe(remaining);
  });

  it('the old days still to generate before the change are not booked twice', async () => {
    const t = course({ elsewhere: 2, open: 2 });
    t.lessons.held.mockResolvedValue(new Set());
    expect((await t.check()).remaining).toBe(4);
  });

  it('the package is used up by both courses: 409 course_finished', async () => {
    const failed = course({ elsewhere: 4, held: 5, open: 3 })
      .check()
      .catch((e: unknown) => errorCode(e));
    expect(await failed).toBe('course_finished');
  });

  it('asks for this package, from the day the change starts', async () => {
    const t = course({ elsewhere: 0 });
    await t.check();
    expect(t.lessons.elsewhere).toHaveBeenCalledWith(SUB_ID, BODY.startsOn);
  });
});
