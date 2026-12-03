import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { Db } from '@/common/db/db.module';
import { ReportLessonRepo } from '@/modules/reporting/reports/shared/report-lesson.repo';
import { ReportNumberRepo } from '@/modules/reporting/reports/shared/report-number';

const lessonRepo = (db: Db) => new ReportLessonRepo(db, new ReportNumberRepo(db));
const row = {
  subscription_id: 'p1',
  student_id: 's1',
  lessons_total: 8,
  lessons_used: 3,
  remaining: 5,
  ended_at: null,
  projected_end_at: '2026-12-20T10:00:00Z',
};

describe('ReportLessonRepo.packages: each student newest package balance', () => {
  it('maps a balance row by its student', async () => {
    const { db } = fakeDb({ v_subscription_balance: [{ data: [row] }] });
    const out = await lessonRepo(db).packages(['s1']);
    expect(out.get('s1')).toEqual({
      subscription_id: 'p1',
      lessons_total: 8,
      lessons_used: 3,
      remaining: 5,
      ended_at: null,
      projected_end_at: '2026-12-20T10:00:00Z',
    });
  });

  it('reads missing counts as zero and skips rows without a student or a package', async () => {
    const empty = { ...row, lessons_total: null, lessons_used: null, remaining: null };
    const rows = [empty, { ...row, student_id: null }, { ...row, student_id: 's2', subscription_id: null }];
    const { db } = fakeDb({ v_subscription_balance: [{ data: rows }] });
    const out = await lessonRepo(db).packages(['s1', 's2']);
    expect([...out.keys()]).toEqual(['s1']);
    expect(out.get('s1')).toMatchObject({ lessons_total: 0, lessons_used: 0, remaining: 0 });
  });

  it('no students: no read', async () => {
    const { db, calls } = fakeDb({});
    expect((await lessonRepo(db).packages([])).size).toBe(0);
    expect(calls).toEqual([]);
  });
});
