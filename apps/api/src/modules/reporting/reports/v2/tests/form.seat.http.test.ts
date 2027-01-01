import { SETTING_DEFAULTS } from '@ab/settings';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AFTER,
  LESSON_ID,
  lessonRow,
  reportRow,
  STUDENT_ID,
} from '@/modules/reporting/reports/tests/reports.fakes';
import { reportsApp } from '@/modules/reporting/reports/tests/test-app';

describe('GET /lessons/:id/report-form for a lesson of a group course', () => {
  let h: Awaited<ReturnType<typeof reportsApp>>;
  beforeAll(async () => {
    h = await reportsApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    h.reset();
    vi.useFakeTimers({ now: AFTER, toFake: ['Date'] });
    vi.mocked(h.settings.all).mockResolvedValue({ ...SETTING_DEFAULTS, report_form_v2: true });
  });
  afterEach(() => vi.useRealTimers());

  it('shows the group’s teacher no private package and no private recitation', async () => {
    const rule = { counted_on: 'seat', series_id: 'g1' };
    h.reports.lesson.mockResolvedValue(lessonRow({ rule }));
    h.reports.byLesson.mockResolvedValue([reportRow({ form_version: 2 })]);
    h.lessons.lessonNumbers.mockResolvedValue(new Map([[STUDENT_ID, 3]]));
    const res = await h.call({ method: 'GET', url: `/lessons/${LESSON_ID}/report-form` });
    expect(res.statusCode).toBe(200);
    expect(h.lessons.packages).toHaveBeenCalledWith([]);
    expect(h.lessons.memory).not.toHaveBeenCalled();
    expect(res.json().entries[0]).toMatchObject({ lesson_no: 3, package: null, memory: null });
  });
});
