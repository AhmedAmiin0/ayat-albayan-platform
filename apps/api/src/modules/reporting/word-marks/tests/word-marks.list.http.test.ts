import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSON_ID, STUDENT, wordMarksApp } from '@/modules/reporting/word-marks/word-marks.fakes';

type App = Awaited<ReturnType<typeof wordMarksApp>>;

describe('GET /lessons/:id/word-marks', () => {
  let t: App;
  beforeAll(async () => {
    t = await wordMarksApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('the lesson teacher and an admin read the stored marks', async () => {
    for (const who of ['teacher', 'admin'] as const) {
      const res = await t.call({ method: 'GET', who });
      expect([res.statusCode, res.json()]).toEqual([
        200,
        { marks: [{ student_id: STUDENT, word: '1:1:1', kind: 'note' }] },
      ]);
    }
    expect(t.repo.list).toHaveBeenCalledWith(LESSON_ID);
  });

  it('another teacher is 403 and a guardian is 403; nothing is read', async () => {
    expect((await t.call({ method: 'GET', who: 'otherTeacher' })).statusCode).toBe(403);
    expect((await t.call({ method: 'GET', who: 'guardian' })).statusCode).toBe(403);
    expect(t.repo.list).not.toHaveBeenCalled();
  });

  it('an unknown lesson is 404', async () => {
    t.repo.lessonOf.mockResolvedValueOnce(null);
    const res = await t.call({ method: 'GET', who: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'lesson_not_found']);
  });
});
