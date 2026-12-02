import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReportLessonQueries } from '@/modules/reporting/reports/shared/report-lesson.queries';

const row = (over: object) => ({
  subscription_id: 'sub-1',
  student_id: 's1',
  lessons_total: 8,
  lessons_used: 3,
  remaining: 5,
  ended_at: null,
  projected_end_at: '2026-02-01T10:00:00Z',
  ...over,
});

describe('ReportLessonQueries.packages', () => {
  it('maps each student to the newest package, missing counts read as zero', async () => {
    const data = [row({}), row({ student_id: 's2', lessons_total: null, remaining: null })];
    const { db } = fakeDb({ v_subscription_balance: [{ data }] });
    const out = await new ReportLessonQueries(db).packages(['s1', 's2']);
    expect(out.get('s1')).toEqual({
      subscription_id: 'sub-1',
      lessons_total: 8,
      lessons_used: 3,
      remaining: 5,
      ended_at: null,
      projected_end_at: '2026-02-01T10:00:00Z',
    });
    expect(out.get('s2')).toMatchObject({ lessons_total: 0, remaining: 0, lessons_used: 3 });
  });

  it('leaves out a row without a student or a package id', async () => {
    const data = [row({ student_id: null }), row({ student_id: 's3', subscription_id: null })];
    const { db } = fakeDb({ v_subscription_balance: [{ data }] });
    expect((await new ReportLessonQueries(db).packages(['s1', 's3'])).size).toBe(0);
  });

  it('reads nothing for no students', async () => {
    const { db } = fakeDb({});
    expect((await new ReportLessonQueries(db).packages([])).size).toBe(0);
  });
});
