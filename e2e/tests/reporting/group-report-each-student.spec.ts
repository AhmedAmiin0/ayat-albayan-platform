import type { Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { withSql } from '../../support/core/schedule';
import { seedGroupLesson } from '../../support/reporting/group-report';
import { fillAttended } from '../../support/reporting/teacher-extra';

// A lesson with two students: the form leads the teacher through a report for each of them.

const g = ar.reports.group;
const fill = (text: string, slots: Record<string, string>) =>
  Object.entries(slots).reduce((line, [key, value]) => line.replace(`{${key}}`, value), text);
const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 2, name: fill(ar.reports.entryFor, { name }) });
const leaving = (page: Page) => page.getByRole('dialog', { name: g.leave.title.one });

const reports = (lessonId: string) =>
  withSql(
    (sql) => sql<{ student: string; status: string; homework: string | null }[]>`
    select student_id as student, status, homework from public.lesson_reports
    where lesson_id = ${lessonId}`,
  );

async function send(page: Page, name: string, homework: string): Promise<void> {
  await fillAttended(page, { homework });
  await page.getByRole('button', { name: fill(g.send, { name }) }).click();
}

test('the first report sent opens the second student; leaving asks; then both are sent', async ({
  asRole,
}) => {
  test.setTimeout(180_000);
  const { lessonId, first, second } = await seedGroupLesson();
  const page = await asRole('teacher');
  await page.goto(`/teacher/report/${lessonId}`);
  const row = page.getByRole('group', { name: g.label });
  await expect(row).toContainText(fill(g.count, { sent: '0', total: '2' }));
  await expect(heading(page, first.name)).toBeVisible();
  await expect(heading(page, second.name)).toBeHidden();

  await send(page, first.name, 'واجب الأولى');
  const line = page.getByTestId('send-status');
  await expect(line).toContainText(fill(g.left.one, { names: second.name }));
  await expect(line).toContainText(first.name);
  await expect(page).toHaveURL(new RegExp(`student=${second.id}`));
  await expect(heading(page, second.name)).toBeFocused();
  await expect(heading(page, first.name)).toBeHidden();
  await expect(row).toContainText(fill(g.count, { sent: '1', total: '2' }));

  const history = page.getByRole('link', { name: ar.reports.history });
  await history.click();
  await expect(leaving(page)).toContainText(second.name);
  await leaving(page).getByRole('button', { name: g.leave.stay.one }).click();
  await expect(leaving(page)).toBeHidden();
  await expect(heading(page, second.name)).toBeVisible();

  await send(page, second.name, 'واجب الثانية');
  await expect(line).toContainText(g.allSent);
  await expect(row).toContainText(fill(g.count, { sent: '2', total: '2' }));
  const sent = await reports(lessonId);
  const homeworkOf = new Map(sent.map((r) => [r.student, r.homework]));
  expect(sent.map((r) => r.status)).toEqual(['submitted', 'submitted']);
  expect(homeworkOf.get(first.id)).toBe('واجب الأولى');
  expect(homeworkOf.get(second.id)).toBe('واجب الثانية');

  await history.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/students/${second.id}`));
  await expect(leaving(page)).toHaveCount(0);
});

test('the lesson on the other student’s file names who is left and opens that student’s form', async ({
  asRole,
}) => {
  test.setTimeout(120_000);
  const { lessonId, first, second } = await seedGroupLesson();
  const page = await asRole('teacher');
  await page.goto(`/teacher/report/${lessonId}?student=${second.id}`);
  await expect(heading(page, second.name)).toBeVisible();
  await send(page, second.name, 'واجب الثانية');
  await expect(heading(page, first.name)).toBeVisible();

  await page.goto(`/teacher/students/${second.id}`);
  const left = page.locator(`a[href="/teacher/report/${lessonId}?student=${first.id}"]`).first();
  await expect(left).toHaveText(fill(g.write, { name: first.name }));
  await left.click();
  await expect(heading(page, first.name)).toBeVisible();
});

test('the back button of the browser: «write it now» stays on the report, «later» goes back', async ({
  asRole,
}) => {
  test.setTimeout(150_000);
  const { lessonId, first, second } = await seedGroupLesson();
  const page = await asRole('teacher');
  await page.goto(`/teacher/report/${lessonId}?student=${second.id}`);
  await send(page, second.name, 'واجب الثانية');
  await expect(heading(page, first.name)).toBeVisible();

  const file = `/teacher/students/${second.id}`;
  await page.goto(file);
  await page.locator(`a[href="/teacher/report/${lessonId}?student=${first.id}"]`).first().click();
  const row = page.getByRole('group', { name: g.label });
  await row.getByRole('button', { name: new RegExp(second.name) }).click();
  await expect(page).toHaveURL(new RegExp(`student=${second.id}`));

  await page.goBack();
  await leaving(page).getByRole('button', { name: g.leave.stay.one }).click();
  await expect(heading(page, first.name)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/teacher/report/${lessonId}\\?student=${first.id}`));

  await page.goBack();
  await leaving(page).getByRole('button', { name: g.leave.leave }).click();
  await expect(page).toHaveURL(new RegExp(file));
  await expect(row).toHaveCount(0);
});
