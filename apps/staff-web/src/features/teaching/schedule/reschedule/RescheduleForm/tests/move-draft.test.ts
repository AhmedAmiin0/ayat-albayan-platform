import { describe, expect, it } from 'vitest';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import {
  courseChangeOf,
  emptyMove,
  moveBody,
  moveDays,
  moveIssues,
} from '@/features/teaching/schedule/reschedule/RescheduleForm/move-draft';

const L = lesson({ id: 'l-1', starts_at: '2026-10-04T14:00:00.000Z' });
const AT = '2026-10-06T14:00:00.000Z';

describe('moveBody', () => {
  it('makes no body before a slot is picked, and the form line reads the generic error', () => {
    expect(moveBody(L, emptyMove())).toBeNull();
    expect(moveIssues(L)(emptyMove())).toEqual([{ path: '', message: 'error', code: 'custom' }]);
  });

  it('moves one lesson with its reason and an override only when given', () => {
    const draft = { ...emptyMove(), startsAt: AT, reason: ' trip ' };
    expect(moveBody(L, draft)).toEqual({ scope: 'one', startsAt: AT, reason: 'trip' });
    expect(moveBody(L, { ...draft, override: 'asked' })).toMatchObject({
      override: { reason: 'asked' },
    });
    expect(moveIssues(L)(draft)).toEqual([]);
  });
});

describe('moveDays', () => {
  it("keeps the admin's days, else shifts the old rule's days to the new slot", () => {
    expect(moveDays(L, { ...emptyMove(), startsAt: AT, byday: [1, 2] })).toEqual([1, 2]);
    expect(moveDays(L, { ...emptyMove(), startsAt: AT })).toContain(2);
    expect(moveDays(L, emptyMove())).toEqual([]);
  });
});

describe('courseChangeOf', () => {
  it('a course lesson’s «this and later» opens its course’s change days', () => {
    const inCourse = { course_subscription_id: 'sub-1' };
    expect(courseChangeOf(inCourse, 'rule')).toBe('sub-1');
    expect(courseChangeOf(inCourse, 'one')).toBeNull();
  });

  it('a lesson of no course moves its rule as before', () => {
    expect(courseChangeOf({ course_subscription_id: null }, 'rule')).toBeNull();
    expect(courseChangeOf({}, 'rule')).toBeNull();
  });
});
