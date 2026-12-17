import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { KEY, LESSON_ID, OTHER_STUDENT, saveBody, STUDENT, wordMarksApp } from '@/modules/reporting/word-marks/word-marks.fakes';

type App = Awaited<ReturnType<typeof wordMarksApp>>;

// docs/73 «API and RLS»: the lesson teacher saves; everyone else is refused and nothing is written.
describe('POST /lessons/:id/word-marks', () => {
  let t: App;
  beforeAll(async () => {
    t = await wordMarksApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('the lesson teacher saves one deduplicated batch under the idempotency key', async () => {
    const mark = { word: '2:255:1', kind: 'mistake' };
    const res = await t.call({ method: 'POST', who: 'teacher', body: saveBody({ marks: [mark, mark] }) });
    expect([res.statusCode, res.json()]).toEqual([200, { saved: 1, replayed: false }]);
    expect(t.repo.save).toHaveBeenCalledWith({
      key: KEY, lessonId: LESSON_ID, studentId: STUDENT, by: 'te-1', marks: [mark],
    });
  });

  it('a replayed key answers the first count with replayed: true', async () => {
    t.repo.save.mockResolvedValueOnce({ saved: 1, replayed: true });
    const res = await t.call({ method: 'POST', who: 'teacher', body: saveBody() });
    expect(res.json()).toEqual({ saved: 1, replayed: true });
  });

  it('another teacher and an admin are 403; nothing is saved', async () => {
    for (const who of ['otherTeacher', 'admin'] as const) {
      const res = await t.call({ method: 'POST', who, body: saveBody() });
      expect([res.statusCode, res.json().code]).toEqual([403, 'not_lesson_teacher']);
    }
    expect(t.repo.save).not.toHaveBeenCalled();
  });

  it('a guardian is 403 at the permission gate', async () => {
    expect((await t.call({ method: 'POST', who: 'guardian', body: saveBody() })).statusCode).toBe(403);
    expect(t.repo.lessonOf).not.toHaveBeenCalled();
  });

  it('a student who is not on the lesson is 400 student_not_on_lesson', async () => {
    const res = await t.call({ method: 'POST', who: 'teacher', body: saveBody({ student_id: OTHER_STUDENT }) });
    expect([res.statusCode, res.json().code]).toEqual([400, 'student_not_on_lesson']);
    expect(t.repo.save).not.toHaveBeenCalled();
  });

  it('an unknown lesson is 404; a bad word key is 400 before any read', async () => {
    t.repo.lessonOf.mockResolvedValueOnce(null);
    expect((await t.call({ method: 'POST', who: 'teacher', body: saveBody() })).statusCode).toBe(404);
    const bad = saveBody({ marks: [{ word: '2-255', kind: 'mistake' }] });
    expect((await t.call({ method: 'POST', who: 'teacher', body: bad })).statusCode).toBe(400);
    expect(t.repo.save).not.toHaveBeenCalled();
  });

  it("a word past its ayah's last word is 400; the ayah's last word saves", async () => {
    const past = saveBody({ marks: [{ word: '1:1:5', kind: 'mistake' }] });
    expect((await t.call({ method: 'POST', who: 'teacher', body: past })).statusCode).toBe(400);
    expect(t.repo.save).not.toHaveBeenCalled();
    const last = saveBody({ marks: [{ word: '1:1:4', kind: 'mistake' }] });
    expect((await t.call({ method: 'POST', who: 'teacher', body: last })).statusCode).toBe(200);
  });
});
