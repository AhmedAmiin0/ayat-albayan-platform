import type { Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { gotoLoaded } from '../../support/core/page-loaded';
import { withSql } from '../../support/core/schedule';
import { ownStaff } from '../../support/people/hr';

// One person's file on the web (docs/81-hr.md §6): the facts, the papers and the end of work.
// Everybody here is invented.

const F = ar.hr.file;
const PARTS = ['hr_enabled', 'hr_staff_file_enabled'] as const;
const PDF = Buffer.from('%PDF-1.4\n%e2e\n');

const turn = async (on: boolean) => {
  for (const key of PARTS) await setSetting(key, on);
};

/** A person of this test alone, with the file open at `query`. */
async function openFile(page: Page, input: { name: string; query?: string }): Promise<string> {
  const id = await withSql((sql) => ownStaff(sql, input.name));
  await gotoLoaded(page, `/admin/staff/${id}${input.query ?? ''}`);
  await expect(page.getByRole('heading', { level: 1, name: input.name })).toBeVisible();
  return id;
}
const papersOf = (member: string) =>
  withSql(
    (sql) => sql<{ valid_until: string | null }[]>`
    select valid_until::text from public.staff_papers where member_id = ${member} and deleted_at is null`,
  );
/** A phone keeps the second action of the head behind «more». */
async function openEnding(page: Page): Promise<void> {
  const open = page.getByRole('button', { name: F.ending.open, exact: true });
  const more = page.getByRole('button', { name: ar.common.more, exact: true });
  await expect(open.or(more).first()).toBeVisible();
  if (await more.isVisible()) await more.click();
  await open.click();
}
const memberOf = (id: string) =>
  withSql(
    (sql) => sql<{ job_title: string | null; ended_on: string | null }[]>`
    select job_title, ended_on::text from public.staff_members where id = ${id}`,
  );

test.describe('one person’s file', () => {
  test.beforeEach(() => turn(true));
  test.afterEach(() => turn(false));

  test('an edit is saved, and one on an older version keeps what was typed', async ({ asRole }) => {
    const page = await asRole('admin');
    const id = await openFile(page, { name: `نورة تجربة ${Date.now()}` });
    await page.getByRole('button', { name: ar.common.edit, exact: true }).click();
    const dialog = page.getByRole('dialog');
    const title = dialog.getByLabel(ar.hr.newPerson.jobTitle);
    await title.fill('مبيعات');

    await withSql(
      (sql) => sql`update public.staff_members set work_kind = 'freelancer',
      version = version + 1 where id = ${id}`,
    );
    await dialog.getByRole('button', { name: ar.common.save, exact: true }).click();
    const changed = dialog.getByRole('alert').filter({ hasText: ar.hr.newPerson.workKind });
    await expect(changed).toBeVisible();
    await expect(title).toHaveValue('مبيعات');

    await dialog.getByRole('button', { name: ar.common.save, exact: true }).click();
    await expect(dialog).toBeHidden();
    expect((await memberOf(id))[0]?.job_title).toBe('مبيعات');
  });

  test('a paper is added with its last day, then deleted for good', async ({ asRole }) => {
    const page = await asRole('admin');
    const id = await openFile(page, { name: `سلمى تجربة ${Date.now()}`, query: '?tab=papers' });
    await page.getByRole('button', { name: F.papers.add, exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(F.papers.form.kind).selectOption({ label: 'الهوية' });
    const file = dialog.locator('input[type=file]');

    await file.setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
    await expect(dialog).toContainText(ar.hr.papers.errors.paper_type);
    expect(await papersOf(id)).toEqual([]);

    await file.setInputFiles({ name: 'هوية.pdf', mimeType: 'application/pdf', buffer: PDF });
    await dialog.getByLabel(F.papers.form.lastDay).fill('2031-05-18');
    await dialog.getByRole('button', { name: F.papers.form.submit }).click();
    await expect(dialog).toBeHidden();
    expect((await papersOf(id)).map((p) => p.valid_until)).toEqual(['2031-05-18']);

    await page.getByRole('button', { name: F.papers.deleteOf.replace('{name}', 'الهوية') }).click();
    await expect(dialog).toContainText(ar.hr.papers.deleteDialog.gone);
    await dialog.getByRole('button', { name: F.papers.delete.yes }).click();
    await expect(dialog).toBeHidden();
    expect(await papersOf(id)).toEqual([]);
  });

  test('work ends on a day with a reason, and the end is taken back', async ({ asRole }) => {
    const page = await asRole('admin');
    const id = await openFile(page, { name: `هالة تجربة ${Date.now()}` });
    await openEnding(page);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(F.ending.nothingOpen);
    await dialog.getByLabel(F.ending.lastDay).fill('2031-01-31');
    await dialog.getByText(ar.hr.staff.endKinds.resigned, { exact: true }).click();
    await dialog.getByRole('button', { name: F.ending.submit }).click();
    await expect(dialog).toBeHidden();
    expect((await memberOf(id))[0]?.ended_on).toBe('2031-01-31');

    await page.getByRole('button', { name: F.ending.undo, exact: true }).click();
    await dialog.getByRole('button', { name: F.ending.undo, exact: true }).click();
    await expect(dialog).toBeHidden();
    expect((await memberOf(id))[0]?.ended_on).toBeNull();
  });
});
