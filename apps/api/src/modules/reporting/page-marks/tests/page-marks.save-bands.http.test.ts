import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  pageBand,
  pageMark,
  pageMarksApp,
  pageMarksBody,
} from '@/modules/reporting/page-marks/page-marks.fakes';

type App = Awaited<ReturnType<typeof pageMarksApp>>;

// docs/78 Part 1: a band is saved by the same teacher batch; only the lesson teacher writes.
describe('POST /lessons/:id/page-marks with highlighter bands', () => {
  let t: App;
  beforeAll(async () => {
    t = await pageMarksApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('the lesson teacher saves rings and bands in one batch', async () => {
    const body = pageMarksBody({ marks: [pageMark(1), pageBand(2)] });
    const res = await t.call({ method: 'POST', who: 'teacher', body });
    expect(res.statusCode).toBe(200);
    expect(t.repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ marks: [pageMark(1), pageBand(2)] }),
    );
  });

  it('a band from anyone but the lesson teacher is 403 not_lesson_teacher', async () => {
    const body = pageMarksBody({ marks: [pageBand(2)] });
    const res = await t.call({ method: 'POST', who: 'otherTeacher', body });
    expect([res.statusCode, res.json().code]).toEqual([403, 'not_lesson_teacher']);
    expect(t.repo.save).not.toHaveBeenCalled();
  });

  it('a band without its colour is 400 before anything is read', async () => {
    const noColor = { ...pageBand(2), color: undefined };
    const res = await t.call({
      method: 'POST',
      who: 'teacher',
      body: pageMarksBody({ marks: [noColor] }),
    });
    expect(res.statusCode).toBe(400);
    expect(t.repo.lessonOf).not.toHaveBeenCalled();
  });
});
