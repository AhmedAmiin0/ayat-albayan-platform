import type { Page } from '@playwright/test';
import { expect, test } from '../../support/core/fixtures';
import { API, bearer, setSetting } from '../../support/core/messages';
import { resetAbrar, withSql } from '../../support/core/schedule';
import { seedPackageStudent } from '../../support/finance/money';
import { apiSubmit, backdateSubmit, reportRow } from '../../support/reporting/teacher-extra';

// A restored copy marks each report without its PDF as quiet (restore/sql/sending-off.sql, held on
// a real copy by db-restore-check). Here the real worker finds such a report: it prints it and
// tells nobody. Without the mark it queues one message: teacher-report-edit-window.spec.ts.

const PDF_WAIT = { timeout: 150_000, intervals: [1_000, 2_000, 5_000] };
const WINDOW_MIN = 30;

/** To the family or the teacher, with the PDF or with the link. */
const reportMessages = (lessonId: string) =>
  withSql(
    (sql) => sql`select template_key, status from public.messages
    where lesson_id = ${lessonId} and template_key like 'report_ready%'`,
  );

const change = (reportId: string, set: { paper_quiet: boolean } | { pdf_status: 'failed' }) =>
  withSql((sql) => sql`update public.lesson_reports set ${sql(set)} where id = ${reportId}`);

async function askAgain(admin: Page, reportId: string): Promise<void> {
  const headers = await bearer(admin);
  const asked = await admin.request.post(`${API}/reports/${reportId}/pdf/retry`, { headers });
  expect(asked.ok()).toBe(true);
}

test.describe('a report that waited in a restored copy (docs/backups.md)', () => {
  // Inside the teacher's edit window the report waits, so it can be marked before it is printed.
  test.beforeEach(() => setSetting('report_teacher_edit_minutes', WINDOW_MIN));
  test.afterEach(() => setSetting('report_teacher_edit_minutes', 0));

  test('gets its PDF and tells nobody, also when it failed and an admin asks again', async ({
    asRole,
  }) => {
    test.setTimeout(420_000);
    const teacherId = await resetAbrar();
    const person = { guardian: 'أم هالة', student: 'هالة' };
    const seed = await seedPackageStudent({ teacherId, paid: true, ...person });
    const lessonId = seed.todayLessonId;
    const teacher = await asRole('teacher');
    await teacher.goto('/teacher');
    const reportId = await apiSubmit(teacher, { lessonId });
    const pdfStatus = async () => (await reportRow(lessonId)).pdf_status;
    expect(await pdfStatus()).toBe('pending');

    await change(reportId, { paper_quiet: true });
    await backdateSubmit(reportId, 1);
    // The message is queued before the report turns ready, so from here on none can follow.
    await expect.poll(pdfStatus, PDF_WAIT).toBe('ready');
    expect((await reportRow(lessonId)).pdf_path).toBeTruthy();
    expect(await reportMessages(lessonId)).toEqual([]);

    await change(reportId, { pdf_status: 'failed' });
    const admin = await asRole('admin');
    await admin.goto('/admin');
    await askAgain(admin, reportId);
    await expect.poll(pdfStatus, PDF_WAIT).toBe('ready');
    expect(await reportMessages(lessonId)).toEqual([]);
  });
});
