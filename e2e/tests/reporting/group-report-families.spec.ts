import { dashboardWorkSchema } from '@ab/money';
import type { Page } from '@playwright/test';
import { expect, test } from '../../support/core/fixtures';
import { API, bearer, setSetting } from '../../support/core/messages';
import { withSql } from '../../support/core/schedule';
import { closeWindow, reportMessages, seedGroupLesson } from '../../support/reporting/group-report';
import { apiSubmit } from '../../support/reporting/teacher-extra';

// Two students of two families on one lesson: every count and every message is per student.

const PDF_WAIT = { timeout: 150_000, intervals: [1_000] };

async function adminWork(page: Page) {
  const res = await page.request.get(`${API}/dashboard/work`, { headers: await bearer(page) });
  expect(res.status()).toBe(200);
  return dashboardWorkSchema.parse(await res.json());
}

const write = async (page: Page, path: string) =>
  page.request.post(`${API}${path}`, { headers: await bearer(page) });

test.describe('a lesson with two students and one report', () => {
  test.skip(({ isMobile }) => isMobile, 'server-side, no layout: the desktop run covers it');

  test('the admin’s list and the payout both wait for the second student', async ({ asRole }) => {
    test.setTimeout(120_000);
    // Inside the list's 90 days, and always in a month that is over.
    const { teacherId, lessonId, first, second } = await seedGroupLesson(88);
    const month = await withSql(async (sql) => {
      await sql`update public.teachers set rate_45 = 70 where id = ${teacherId}`;
      await sql`delete from public.teacher_payouts where teacher_id = ${teacherId}`;
      const [row] = await sql<{ month: string }[]>`
        select to_char(l.starts_at at time zone t.tz, 'YYYY-MM') as month
        from public.lessons l join public.teachers t on t.id = l.teacher_id
        where l.id = ${lessonId}`;
      return row?.month ?? '';
    });
    const admin = await asRole('admin');
    await admin.goto('/admin');
    const teacher = await asRole('teacher');
    await teacher.goto('/teacher');
    const waiting = async () =>
      (await adminWork(admin)).pending_reports.items
        .filter((r) => r.lesson_id === lessonId)
        .map((r) => r.student.id);
    const approve = async () => {
      expect((await write(admin, `/payouts/${month}/generate`)).status()).toBeLessThan(300);
      const [row] = await withSql(
        (sql) => sql<{ id: string }[]>`
        select id from public.teacher_payouts where teacher_id = ${teacherId}`,
      );
      return write(admin, `/payouts/${row?.id ?? ''}/approve`);
    };

    expect((await waiting()).toSorted()).toEqual([first.id, second.id].toSorted());
    await apiSubmit(teacher, { lessonId, studentId: first.id });
    expect(await waiting()).toEqual([second.id]);
    const blocked = await approve();
    expect(blocked.status()).toBe(409);
    expect(await blocked.json()).toMatchObject({ code: 'reports_pending', count: 1 });

    await apiSubmit(teacher, { lessonId, studentId: second.id });
    expect(await waiting()).toEqual([]);
    expect((await approve()).status()).toBeLessThan(300);
  });
});

test.describe('what the two families get', () => {
  test.skip(({ isMobile }) => isMobile, 'server-side, no layout: the desktop run covers it');
  test.beforeEach(() => setSetting('report_teacher_edit_minutes', 30));
  test.afterEach(() => setSetting('report_teacher_edit_minutes', 0));

  test('each only its own child’s report, each after its own time to correct', async ({
    asRole,
  }) => {
    test.setTimeout(420_000);
    const { lessonId, first, second } = await seedGroupLesson();
    const teacher = await asRole('teacher');
    await teacher.goto('/teacher');
    const ofFirst = { guardian: first.guardianId, student: first.name };
    const ofSecond = { guardian: second.guardianId, student: second.name };

    const firstReport = await apiSubmit(teacher, { lessonId, studentId: first.id });
    expect(await reportMessages(lessonId)).toEqual([]);
    await closeWindow(firstReport);
    await expect.poll(() => reportMessages(lessonId), PDF_WAIT).toEqual([ofFirst]);

    const secondReport = await apiSubmit(teacher, { lessonId, studentId: second.id });
    expect(await reportMessages(lessonId)).toEqual([ofFirst]);
    await closeWindow(secondReport);
    await expect.poll(() => reportMessages(lessonId), PDF_WAIT).toEqual([ofFirst, ofSecond]);
  });
});
