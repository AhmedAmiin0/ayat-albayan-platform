import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import type { Db } from '@/common/db/db.module';
import { ReportLessonRepo } from '@/modules/reporting/reports/shared/report-lesson.repo';
import { ReportNumberRepo } from '@/modules/reporting/reports/shared/report-number';

const lessonQueries = (db: Db) => new ReportLessonRepo(db, new ReportNumberRepo(db));
const content = (to: number) => ({
  segments: [{ kind: 'new', surah: 67, from: 1, to, grade: 'good' }],
});
const report = (id: string, studentId: string, to: number) => ({
  id,
  student_id: studentId,
  form_version: 2,
  content: content(to),
});

describe('ReportLessonRepo.memory reads a bounded history per student', () => {
  it('limits each student to thirty reports plus the excluded ones', async () => {
    const { db, calls } = fakeDb({
      lesson_reports: [{ data: [report('a1', 's1', 30), report('a2', 's1', 20)] }, { data: [] }],
    });
    await lessonQueries(db).memory(['s1', 's2'], ['a1']);
    const limits = calls.filter((c) => c.method === 'limit').map((c) => c.args);
    expect(limits).toEqual([[31], [31]]);
    const students = calls.filter((c) => c.args[0] === 'student_id').map((c) => c.args[1]);
    expect(students).toEqual(['s1', 's2']);
  });

  it('keeps each history apart and drops the reports on this form', async () => {
    const { db } = fakeDb({
      lesson_reports: [
        { data: [report('a1', 's1', 30), report('a2', 's1', 20)] },
        { data: [report('b1', 's2', 9)] },
        { data: [] },
      ],
    });
    const out = await lessonQueries(db).memory(['s1', 's2', 's3'], ['a1']);
    expect(out.get('s1')?.last.new).toEqual({ surah: 67, from: 1, to: 20 });
    expect(out.get('s2')?.last.new).toEqual({ surah: 67, from: 1, to: 9 });
    expect(out.get('s3')?.last.new).toBeNull();
  });

  it('leaves out the reports of a group course: they are not the private track', async () => {
    const f = fakeDb({ lesson_reports: [{ data: [] }] });
    await lessonQueries(f.db).memory(['s1'], []);
    expect(seatsLeftOut(f, 'lesson_reports', 'lesson_students.lessons.')).toBe(true);
  });
});
