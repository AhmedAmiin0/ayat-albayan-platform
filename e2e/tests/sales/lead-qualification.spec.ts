import type { Locator, Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { openThread } from '../../support/messaging/inbox';
import { freshDigits } from '../../support/core/messages';
import { withSql } from '../../support/core/schedule';
import { stubInbound, stubReset } from '../../support/core/wa-stub';
import { sidePanel } from '../../support/messaging/thread-panel';

// Lead qualification (R-LEAD-03, L1) and funnel moves (R-LEAD-01); messaging stays off.

const day = ar.enums.weekday;
const L = ar.leads;
const exact = { exact: true } as const;

const leadOf = (phone: string) => withSql((sql) => sql<{ status: string; qualification: unknown }[]>`
  select status, qualification from public.leads where phone_e164 = ${phone}`).then((rows) => rows[0]);

// Scoped to the shown panel: under a 48rem thread a hidden inline copy sits beside the sheet's.
async function moveTo(page: Page, status: keyof typeof ar.enums.leadStatus): Promise<void> {
  const panel = await sidePanel(page, 'lead');
  const label = ar.enums.leadStatus[status];
  await panel.getByLabel(L.changeStatus, exact).selectOption({ label });
  await panel.getByRole('button', { name: ar.inbox.applyStatus, exact: true }).click();
}

async function openEdit(page: Page): Promise<Locator> {
  const panel = await sidePanel(page, 'lead');
  await panel.getByRole('button', { name: ar.inbox.editLeadData, exact: true }).click({ timeout: 30_000 });
  const form = page.getByRole('dialog', { name: ar.inbox.editLeadDataTitle });
  await expect(form).toBeVisible();
  return form;
}

test.describe('lead qualification and status (R-LEAD-03, R-LEAD-01)', () => {
  test.beforeEach(async () => {
    await stubReset();
  });

  test('the whole form is saved by label, then the status moves; an invalid move is not offered', async ({ asRole }) => {
    test.setTimeout(90_000);
    const digits = freshDigits();
    const phone = `+${digits}`;
    const name = `أم عمر ${digits.slice(-4)}`;
    expect((await stubInbound({ from: digits, name, text: 'عايز أسجل ابني' })).status).toBe(200);
    const admin = await asRole('admin');
    await openThread(admin, name);
    const panel = await sidePanel(admin, 'lead');
    // The aside shows a summary; editing opens every question in a dialog.
    await expect(panel.getByText(ar.inbox.noLeadData, exact)).toBeVisible({ timeout: 30_000 });
    let form = await openEdit(admin);

    await form.getByLabel(L.studentName, exact).fill('عمر');
    await form.getByLabel(L.studentAge, exact).fill('9');
    await form.getByLabel(L.gender, exact).selectOption({ label: ar.enums.gender.male });
    await form.getByLabel(L.country, exact).fill('مصر');
    await form.getByLabel(L.level, exact).fill('بيقرا بالتهجي');
    await form.getByLabel(L.memorized, exact).fill('جزء عم');
    await form.getByLabel(L.goal, exact).fill('حفظ القرآن');
    await form.getByLabel(L.riwaya, exact).fill('حفص');
    await form.getByRole('checkbox', { name: day['0'], ...exact }).check();
    await form.getByRole('checkbox', { name: day['2'], ...exact }).check();
    const hours = form.getByRole('group', { name: L.preferredTime });
    await hours.getByLabel(ar.availability.from, exact).selectOption('16:00');
    await hours.getByLabel(ar.availability.to, exact).selectOption('18:00');
    await form.getByLabel(L.tz, exact).selectOption('Africa/Cairo');
    await form.getByRole('button', { name: ar.common.save, exact: true }).click();
    await expect(admin.getByRole('status')).toHaveText(ar.inbox.qualificationSaved);
    await expect(form).toBeHidden();
    await expect(panel.getByText('عمر', exact)).toBeVisible();

    expect((await leadOf(phone))?.qualification).toMatchObject({
      student_name: 'عمر', age: 9, gender: 'male', country: 'مصر', level: 'بيقرا بالتهجي',
      memorized: 'جزء عم', goal: 'حفظ القرآن', riwaya: 'حفص', available_days: [0, 2],
      preferred_from: '16:00', preferred_to: '18:00', tz: 'Africa/Cairo',
    });
    // Reload: the form is filled from the saved qualification, not from the page state.
    await admin.reload();
    form = await openEdit(admin);
    await expect(form.getByLabel(L.studentName, exact)).toHaveValue('عمر');
    await expect(form.getByLabel(L.studentAge, exact)).toHaveValue('9');
    await expect(form.getByRole('checkbox', { name: day['2'], ...exact })).toBeChecked();
    await admin.keyboard.press('Escape');
    await expect(form).toBeHidden();

    // new → interested_no_slot is a funnel move; trial_done from there is not, so it is not listed.
    await moveTo(admin, 'interested_no_slot');
    await expect(admin.getByRole('status')).toHaveText(ar.inbox.statusSaved);
    expect((await leadOf(phone))?.status).toBe('interested_no_slot');
    const select = (await sidePanel(admin, 'lead')).getByLabel(L.changeStatus, exact);
    await expect(select.getByRole('option', { name: ar.enums.leadStatus.trial_booked })).toHaveCount(1);
    await expect(select.getByRole('option', { name: ar.enums.leadStatus.trial_done })).toHaveCount(0);
  });
});
