import { describe, expect, it } from 'vitest';
import { submitColumns } from '@/modules/reporting/reports/report.mapper';
import {
  ADMIN,
  AFTER,
  FULL_GRADES,
  LESSON_ID,
  reportRow,
  STARTS_AT,
  STUDENT_ID,
} from '@/modules/reporting/reports/tests/reports.fakes';
import {
  lessonOutcome,
  type SubmitPlanInput,
} from '@/modules/reporting/reports/submit/submit-plan';

const lesson = (over: Partial<SubmitPlanInput['lesson']> = {}): SubmitPlanInput['lesson'] => ({
  id: LESSON_ID,
  status: 'scheduled',
  starts_at: STARTS_AT,
  rule: { counted_on: 'seat' },
  ...over,
});

const input = (over: Partial<SubmitPlanInput> = {}): SubmitPlanInput => ({
  report: reportRow(),
  lesson: lesson(),
  current: { attendance: null, chargeable: false },
  columns: submitColumns({ attendance: 'absent', grades: FULL_GRADES, overall: 'excellent' }),
  attendance: 'absent',
  actor: ADMIN.id,
  now: AFTER,
  lateCancelHours: null,
  ...over,
});

describe('lessonOutcome: the report of one child in a group course', () => {
  it('says nothing about the attendance of the other children', () => {
    const [change] = lessonOutcome(input()).lesson_change?.changes ?? [];
    expect(change).not.toHaveProperty('attendance');
    expect(change).toMatchObject({
      to_status: 'no_show',
      chargeable: false,
      students: [{ student_id: STUDENT_ID, attendance: 'absent', chargeable: false }],
    });
  });

  it('a private lesson keeps the event for every child on it, as today', () => {
    for (const rule of [null, { counted_on: 'package' }]) {
      const out = lessonOutcome(input({ lesson: lesson({ rule }) }));
      expect(out.lesson_change?.changes?.[0]).toMatchObject({
        attendance: 'absent',
        chargeable: true,
      });
    }
  });

  it('a later report on the same lesson never charges a package', () => {
    const done = input({ lesson: lesson({ status: 'completed' }) });
    expect(lessonOutcome(done)).toEqual({ student: { attendance: 'absent', chargeable: false } });
    const same = { ...done, current: { attendance: 'absent', chargeable: false } } as const;
    expect(lessonOutcome(same)).toEqual({});
  });
});
