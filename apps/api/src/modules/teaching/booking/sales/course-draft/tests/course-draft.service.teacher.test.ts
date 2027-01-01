import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conflict } from '@/common/http/errors';
import type { TeacherFit } from '@/modules/people/teachers/fit';
import {
  aFit,
  aFitNobodyChose,
  aManForAGirl,
  aStudentFile,
  REFUSED,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { fakePlanner, STUDENTS, TEACHER } from '@/modules/teaching/booking/booking.fakes';
import { SalesCourse } from '@/modules/teaching/booking/sales/course/sales-course.service';
import {
  BOOKING,
  REQ,
  setup,
  SUB,
  USER,
} from '@/modules/teaching/booking/sales/course-draft/tests/course-draft.fakes';

const refused = conflict('gender_rule');
const PAID_AT = new Date(`${REQ.startsOn}T06:00:00Z`);
const [STUDENT = ''] = 'studentIds' in REQ ? REQ.studentIds : [];
const assertHers = (fit: TeacherFit) =>
  fit.assertPair({ teacherId: REQ.teacherId, studentIds: [STUDENT] });

/** The payment books through the real planner, with who teaches whom on that day. */
function confirmWith({ env, drafts }: ReturnType<typeof setup>, fit: TeacherFit) {
  const { planner, queries } = fakePlanner({}, fit);
  const [her] = STUDENTS;
  queries.students.mockResolvedValue(her ? [{ ...her, id: STUDENT }] : []);
  queries.teacher.mockResolvedValue({ ...TEACHER, id: REQ.teacherId });
  env.booking.book.mockImplementation(async (req, _by, opts) => {
    await planner.prepare({ ...req, override: { reason: 'x' } }, opts);
    return BOOKING;
  });
  return drafts.confirm(SUB, PAID_AT);
}

describe('CourseDrafts: a man for a girl (R-OPEN)', () => {
  beforeEach(() => vi.useFakeTimers({ now: PAID_AT, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('is refused before the family pays: no draft is saved', async () => {
    const t = setup({ held: [true, true] });
    t.env.course.assertTeacher.mockRejectedValueOnce(refused);
    await expect(t.drafts.save(REQ, USER)).rejects.toBe(refused);
    expect(t.env.course.assertTeacher).toHaveBeenCalledWith(REQ);
    expect(t.repo.save).not.toHaveBeenCalled();
    expect(t.rows.size).toBe(0);
  });

  it('is asked of the plan before it is saved, and of nobody while the rule was never on', async () => {
    const plans = (fit: TeacherFit) =>
      new SalesCourse({} as never, {} as never, {} as never, fit).assertTeacher(REQ);
    await expect(plans(aManForAGirl(REQ.teacherId, [STUDENT]))).rejects.toMatchObject(REFUSED);
    const off = aManForAGirl(REQ.teacherId, [STUDENT], aFitNobodyChose);
    await expect(plans(off)).resolves.toBeUndefined();
  });

  it('an assistant is told first that the student is not hers', async () => {
    const t = setup({ held: [true, true] });
    const notHers = conflict('not_your_student');
    t.env.sales.allowed.mockRejectedValueOnce(notHers);
    t.env.course.assertTeacher.mockRejectedValue(refused);
    await expect(t.drafts.save(REQ, USER)).rejects.toBe(notHers);
  });

  it('is not asked again once the family has paid: his course with her may have ended since', async () => {
    const t = setup({ held: [true, true] });
    const his = aFit({
      teachers: { [REQ.teacherId]: 'male' },
      students: [aStudentFile({ id: STUDENT })],
      planned: { [STUDENT]: [REQ.teacherId] },
    });
    t.env.course.assertTeacher.mockImplementation(() => assertHers(his));
    await t.drafts.save(REQ, USER);
    const after = aManForAGirl(REQ.teacherId, [STUDENT]);
    await expect(assertHers(after)).rejects.toMatchObject(REFUSED);
    expect(await confirmWith(t, after)).toBe('booked');
    expect(t.env.due.clash).not.toHaveBeenCalled();
    expect(t.rows.size).toBe(0);
  });

  it('a plan saved while the rule was off is booked too: the money has been taken', async () => {
    const t = setup({ held: [true, true] });
    await t.drafts.save(REQ, USER);
    expect(await confirmWith(t, aManForAGirl(REQ.teacherId, [STUDENT]))).toBe('booked');
  });
});
