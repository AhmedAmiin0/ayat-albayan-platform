import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReportsRepo } from '@/modules/reporting/reports/shared/reports.repo';
import { lessonRow, STUDENT_ID } from '@/modules/reporting/reports/tests/reports.fakes';

describe('ReportsRepo.ensureDrafts — «البرنامج *» prefill', () => {
  it('each draft starts with the student’s program (the teacher may change it afterwards)', async () => {
    const lesson = lessonRow();
    const [first] = lesson.lesson_students;
    if (!first?.student) throw new Error('fixture');
    lesson.lesson_students = [
      { ...first, student: { ...first.student, program: 'arabic' } },
      { ...first, student_id: 'sibling', student: { ...first.student, id: 'sibling', program: 'islamic_studies' } },
    ];
    const { db, argsOf } = fakeDb({ lesson_reports: [{}] });
    await new ReportsRepo(db).ensureDrafts(lesson, { actorId: 'actor', formVersion: 1 });
    const [rows, options] = argsOf('lesson_reports', 'upsert') ?? [];
    expect(rows).toMatchObject([
      { student_id: STUDENT_ID, program: 'arabic' },
      { student_id: 'sibling', program: 'islamic_studies' },
    ]);
    expect(options).toMatchObject({ ignoreDuplicates: true });
  });
});
