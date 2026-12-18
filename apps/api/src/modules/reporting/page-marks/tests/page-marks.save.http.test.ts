import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BOOK,
  KEY,
  LESSON_ID,
  OTHER_BOOK,
  OTHER_STUDENT,
  pageMark,
  pageMarksBody,
  pageMarksApp,
  STUDENT,
  TEACHER_ID,
  TEACHER_LOGIN,
} from '@/modules/reporting/page-marks/page-marks.fakes';

type App = Awaited<ReturnType<typeof pageMarksApp>>;

// docs/74 «Report»: the lesson teacher saves the room's book marks; everyone else is refused.
describe('POST /lessons/:id/page-marks', () => {
  let t: App;
  beforeAll(async () => {
    t = await pageMarksApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('the lesson teacher saves one deduplicated batch under the idempotency key', async () => {
    const body = pageMarksBody({ marks: [pageMark(1), pageMark(1)] });
    const res = await t.call({ method: 'POST', who: 'teacher', body });
    expect([res.statusCode, res.json()]).toEqual([200, { saved: 1, replayed: false }]);
    expect(t.repo.openBooks).toHaveBeenCalledWith(TEACHER_ID, [BOOK]);
    expect(t.repo.save).toHaveBeenCalledWith({
      key: KEY,
      lessonId: LESSON_ID,
      studentId: STUDENT,
      by: TEACHER_LOGIN,
      marks: [pageMark(1)],
    });
  });

  it('a repeated batch is saved once: the replay answers the first count', async () => {
    t.repo.save.mockResolvedValueOnce({ saved: 1, replayed: true });
    const res = await t.call({ method: 'POST', who: 'teacher', body: pageMarksBody() });
    expect(res.json()).toEqual({ saved: 1, replayed: true });
  });

  it('the same key for another lesson is 409 page_mark_key_reused', async () => {
    const { conflict } = await import('@/common/http/errors');
    t.repo.save.mockRejectedValueOnce(conflict('page_mark_key_reused'));
    const res = await t.call({ method: 'POST', who: 'teacher', body: pageMarksBody() });
    expect([res.statusCode, res.json().code]).toEqual([409, 'page_mark_key_reused']);
  });

  it('another teacher and an admin are 403; nothing is read or saved', async () => {
    for (const who of ['otherTeacher', 'admin'] as const) {
      const res = await t.call({ method: 'POST', who, body: pageMarksBody() });
      expect([res.statusCode, res.json().code]).toEqual([403, 'not_lesson_teacher']);
    }
    expect(t.repo.openBooks).not.toHaveBeenCalled();
    expect(t.repo.save).not.toHaveBeenCalled();
  });

  it('a guardian is 403 at the permission gate', async () => {
    const res = await t.call({ method: 'POST', who: 'guardian', body: pageMarksBody() });
    expect(res.statusCode).toBe(403);
    expect(t.repo.lessonOf).not.toHaveBeenCalled();
  });

  it('a student who is not on the lesson is 400 student_not_on_lesson', async () => {
    const body = pageMarksBody({ student_id: OTHER_STUDENT });
    const res = await t.call({ method: 'POST', who: 'teacher', body });
    expect([res.statusCode, res.json().code]).toEqual([400, 'student_not_on_lesson']);
    expect(t.repo.save).not.toHaveBeenCalled();
  });

  it('a mark on a book the lesson teacher may not open is 400 book_not_open', async () => {
    const body = pageMarksBody({ marks: [pageMark(1), pageMark(2, { book_id: OTHER_BOOK })] });
    const res = await t.call({ method: 'POST', who: 'teacher', body });
    expect([res.statusCode, res.json().code]).toEqual([400, 'book_not_open']);
    expect(t.repo.openBooks).toHaveBeenCalledWith(TEACHER_ID, [BOOK, OTHER_BOOK]);
    expect(t.repo.save).not.toHaveBeenCalled();
  });

  it('an unknown lesson is 404; more than 500 marks or a mark off the page is 400', async () => {
    t.repo.lessonOf.mockResolvedValueOnce(null);
    expect(
      (await t.call({ method: 'POST', who: 'teacher', body: pageMarksBody() })).statusCode,
    ).toBe(404);
    const many = pageMarksBody({ marks: Array.from({ length: 501 }, () => pageMark()) });
    expect((await t.call({ method: 'POST', who: 'teacher', body: many })).statusCode).toBe(400);
    const off = pageMarksBody({ marks: [pageMark(1, { x: 1.5 })] });
    expect((await t.call({ method: 'POST', who: 'teacher', body: off })).statusCode).toBe(400);
    expect(t.repo.save).not.toHaveBeenCalled();
  });
});
