import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReportPageRepo } from './report-page.repo';

describe('ReportPageRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ lesson_reports: [{ error: PG_ERRORS.unique }] });
    expect(
      await answerOfRejection(new ReportPageRepo(db).report({ by: 'public', value: 'p1' })),
    ).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ lesson_reports: [{ error: PG_ERRORS.other }] });
    expect(
      await answerOfRejection(new ReportPageRepo(db).report({ by: 'public', value: 'p1' })),
    ).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

describe('ReportPageRepo.facts: what the PDF download name needs', () => {
  const row = { lesson_id: 'l1', student_id: 's1', teacher_id: 't1' };
  const tables = () => ({
    lessons: [{ data: { starts_at: '2026-10-04T14:00:00Z', rule: { package: 'trial' } } }],
    students: [{ data: { name: 'سهيلة', code: 'AB-0001' } }],
    teachers: [{ data: { id: 't1' } }],
    v_package_lessons: [{ data: { n: 3 } }],
    subscriptions: [{ data: [{ id: 'p1', lessons_total: 8, starts_on: '2026-10-01' }] }],
  });


  it('the rule package, the package lesson n and the student packages', async () => {
    const { db, calls } = fakeDb(tables());
    const facts = await new ReportPageRepo(db).facts(row);
    expect(facts).toMatchObject({
      lesson: { rule: { package: 'trial' } },
      packageN: 3,
      packages: [{ id: 'p1', lessonsTotal: 8, startsOn: '2026-10-01' }],
    });
    const lessonSelect = calls.find((c) => c.table === 'lessons' && c.method === 'select');
    expect(lessonSelect?.args[0]).toContain('rule:schedule_rules(package)');
  });

  it("never reads the teacher's phone: the page has no use for it", async () => {
    const { db, calls } = fakeDb(tables());
    await new ReportPageRepo(db).facts(row);
    const teacherSelect = calls.find((c) => c.table === 'teachers' && c.method === 'select');
    expect(teacherSelect?.args[0]).toBe('id, display_name_ar, profile_id');
  });

  it('a failed package read throws', async () => {
    const { db } = fakeDb({ ...tables(), subscriptions: [{ error: PG_ERRORS.other }] });
    await expect(new ReportPageRepo(db).facts(row)).rejects.toThrow();
  });
});
