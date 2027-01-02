import { describe, expect, it } from 'vitest';
import { submitColumns } from '@/modules/reporting/reports/report.mapper';
import {
  ADMIN,
  AFTER,
  FAMILY_ID,
  FULL_GRADES,
  lessonRow,
  OTHER_FAMILY_ID,
  reportRow,
  SIBLING_ID,
} from '@/modules/reporting/reports/tests/reports.fakes';
import {
  lessonOutcome,
  type SubmitPlanInput,
} from '@/modules/reporting/reports/submit/submit-plan';

const SAYS = ['on_time', 'late', 'absent', 'excused'] as const;

/** An open lesson on a package with a second child, of the same guardian or of another. */
const lessonWith = (guardian: string, over: Partial<SubmitPlanInput['lesson']> = {}) => {
  const first = lessonRow().lesson_students;
  const second = first.map((s) => ({
    ...s,
    student_id: SIBLING_ID,
    student: s.student && { ...s.student, id: SIBLING_ID, guardian_id: guardian },
  }));
  return { ...lessonRow(), lesson_students: [...first, ...second], ...over };
};

const input = (over: Partial<SubmitPlanInput>): SubmitPlanInput => ({
  report: reportRow(),
  lesson: lessonWith(OTHER_FAMILY_ID),
  current: { attendance: null, chargeable: true },
  columns: submitColumns({ attendance: 'absent', grades: FULL_GRADES, overall: 'excellent' }),
  attendance: 'absent',
  actor: ADMIN.id,
  now: AFTER,
  lateCancelHours: null,
  ...over,
});

describe('lessonOutcome: students of two families on a package', () => {
  it.each(SAYS)('the first report says %s: only its own child, nothing of the lesson', (said) => {
    const out = lessonOutcome(input({ attendance: said }));
    expect(out).toEqual({ student: { attendance: said, chargeable: said !== 'excused' } });
  });

  it.each(SAYS)('brothers and sisters, %s: the whole lesson, as before', (said) => {
    const out = lessonOutcome(input({ attendance: said, lesson: lessonWith(FAMILY_ID) }));
    expect(out.student).toBeUndefined();
    expect(out.lesson_change?.changes?.[0]).toMatchObject({
      attendance: said,
      chargeable: said !== 'excused',
    });
  });

  it('a confirmed lesson and one with a rule on the package: the same', () => {
    const rule = { counted_on: 'package', series_id: null };
    const lesson = lessonWith(OTHER_FAMILY_ID, { status: 'confirmed', rule });
    expect(lessonOutcome(input({ lesson }))).not.toHaveProperty('lesson_change');
  });
});
