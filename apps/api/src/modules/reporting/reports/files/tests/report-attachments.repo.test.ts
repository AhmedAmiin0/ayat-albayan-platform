import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReportAttachmentsRepo } from '@/modules/reporting/reports/files/report-attachments.repo';

describe('ReportAttachmentsRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ report_attachments: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new ReportAttachmentsRepo(db).get('r1', 'a1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ report_attachments: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new ReportAttachmentsRepo(db).get('r1', 'a1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

describe('ReportAttachmentsRepo.pdfName: what the PDF download name is made of', () => {
  const tables = () => ({
    students: [{ data: { name: 'سلمى', code: 'AB-0183', guardian: { tz: 'Asia/Riyadh' } } }],
    lessons: [{ data: { starts_at: '2026-09-29T14:00:00Z', rule: { package: 'trial' } } }],
    v_package_lessons: [{ data: { n: 4 } }],
    subscriptions: [{ data: [{ id: 'p1', lessons_total: 8, starts_on: '2026-09-01' }] }],
  });

  const ids = { studentId: 's1', lessonId: 'l1' };

  it('the student, the guardian zone, the trial flag and the package numbers', async () => {
    const { db } = fakeDb(tables());
    expect(await new ReportAttachmentsRepo(db).pdfName(ids)).toMatchObject({
      student: { name: 'سلمى', code: 'AB-0183' },
      startsAt: new Date('2026-09-29T14:00:00Z'),
      tz: 'Asia/Riyadh',
      trial: true,
      packageN: 4,
      packages: [{ id: 'p1', lessonsTotal: 8 }],
    });
  });

  it('no lesson: null', async () => {
    const { db } = fakeDb({ ...tables(), lessons: [{ data: null }] });
    expect(await new ReportAttachmentsRepo(db).pdfName(ids)).toBeNull();
  });
});
