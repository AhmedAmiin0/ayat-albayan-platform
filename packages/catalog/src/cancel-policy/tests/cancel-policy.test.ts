import { describe, expect, it } from 'vitest';
import { LESSON_STATUSES } from '../../enums';
import { CANCEL_BY, CANCEL_POLICY, CANCELLED_BY, cancelPolicyOf } from '..';

describe('CANCEL_POLICY (docs/72 Part 7 item 1)', () => {
  it("a teacher's cancel returns the lesson to the package and is unpaid", () => {
    expect(CANCEL_POLICY.teacher).toEqual({ chargesPackage: 'never', paysTeacher: false });
  });

  it("an admin's cancel is free and unpaid; a student's charges only when late", () => {
    expect(CANCEL_POLICY.admin).toEqual({ chargesPackage: 'never', paysTeacher: false });
    expect(CANCEL_POLICY.student).toEqual({ chargesPackage: 'when_late', paysTeacher: false });
  });

  it('has one row per canceller and is frozen', () => {
    expect(Object.keys(CANCEL_POLICY).sort()).toEqual([...CANCEL_BY].sort());
    expect(Object.isFrozen(CANCEL_POLICY)).toBe(true);
  });
});

describe('CANCELLED_BY and cancelPolicyOf', () => {
  it('names the canceller of the three cancel statuses only', () => {
    const named = LESSON_STATUSES.filter((s) => CANCELLED_BY[s] !== null);
    expect(named).toEqual(['excused', 'cancelled_by_teacher', 'cancelled_by_admin']);
    expect([CANCELLED_BY.cancelled_by_teacher, CANCELLED_BY.cancelled_by_admin]).toEqual([
      'teacher',
      'admin',
    ]);
    expect(CANCELLED_BY.excused).toBe('student');
  });

  it('reads the rule of a cancel status', () => {
    expect(cancelPolicyOf('cancelled_by_teacher')).toBe(CANCEL_POLICY.teacher);
    expect(cancelPolicyOf('cancelled_by_admin')).toBe(CANCEL_POLICY.admin);
    expect(cancelPolicyOf('excused')).toBe(CANCEL_POLICY.student);
  });

  it('answers null for an outcome, an open, a moved or an unknown status', () => {
    const none = ['completed', 'scheduled', 'rescheduled', 'no_show', 'nonsense', ''];
    expect(none.map(cancelPolicyOf)).toEqual(none.map(() => null));
  });
});
