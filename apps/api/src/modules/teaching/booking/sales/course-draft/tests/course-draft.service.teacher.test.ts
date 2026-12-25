import { describe, expect, it } from 'vitest';
import { conflict } from '@/common/http/errors';
import {
  REQ,
  setup,
  SUB,
  USER,
} from '@/modules/teaching/booking/sales/course-draft/tests/course-draft.fakes';

const refused = conflict('gender_rule');

describe('CourseDrafts: a man for a girl (R-OPEN)', () => {
  it('is refused before the family pays: no draft is saved', async () => {
    const t = setup({ held: [true, true] });
    t.env.course.assertTeacher.mockRejectedValueOnce(refused);
    await expect(t.drafts.save(REQ, USER)).rejects.toBe(refused);
    expect(t.env.course.assertTeacher).toHaveBeenCalledWith(REQ);
    expect(t.repo.save).not.toHaveBeenCalled();
    expect(t.rows.size).toBe(0);
  });

  it('an assistant is told first that the student is not hers', async () => {
    const t = setup({ held: [true, true] });
    const notHers = conflict('not_your_student');
    t.env.sales.allowed.mockRejectedValueOnce(notHers);
    t.env.course.assertTeacher.mockRejectedValue(refused);
    await expect(t.drafts.save(REQ, USER)).rejects.toBe(notHers);
  });

  it('refused only after the payment: the staff read that reason, not a taken time', async () => {
    const t = setup({ held: [true, true] });
    await t.drafts.save(REQ, USER);
    t.env.booking.book.mockRejectedValueOnce(refused);
    expect(await t.drafts.confirm(SUB)).toBe('teacher');
    const why = expect.objectContaining({ savedBy: USER.id, reason: 'teacher' });
    expect(t.env.due.clash).toHaveBeenCalledWith(SUB, why);
    expect(t.rows.size).toBe(1);
  });
});
