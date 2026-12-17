import { formatAmount, PRICE_TABLE_V1 } from '@ab/money';
import { priceListVersionSchema } from '@ab/shared';
import type { Locator, Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { seedPackageStudent } from '../../support/finance/money';
import { guardianPhoneOf, uniqueName } from '../../support/finance/money-extra';
import {
  firstVersionId,
  pinStudent,
  restoreFirstPrices,
} from '../../support/finance/price-versions';
import { resetAbrar, seedFamily } from '../../support/core/schedule';

// Versioned prices (docs/71 Part 4): new students get the newest version, old students keep
// theirs until an admin changes their plan.

const SAR = ar.pricing.currencies.SAR;
const w = ar.priceVersions;
const OLD_PRICE = PRICE_TABLE_V1.weekly.base[90];
const NEW_PRICE = OLD_PRICE + 10;
const shows = (amount: number) => `${formatAmount(amount)} ${SAR}`;
interface Sent {
  url: () => string;
  request: () => { method: () => string };
}
const sent = (method: string, path: string) => (r: Sent) =>
  r.url().endsWith(path) && r.request().method() === method;

/** The weekly 90-minute package in SAR; the figure is the API's quote for it. */
async function weeklyQuote(dialog: Locator): Promise<Locator> {
  await dialog.getByLabel(ar.subscriptions.package, { exact: true }).selectOption('weekly');
  await dialog.getByLabel(ar.subscriptions.duration, { exact: true }).selectOption('90');
  await dialog.getByLabel(ar.subscriptions.country, { exact: true }).selectOption('SA');
  return dialog.getByRole('figure');
}

async function publishNewWeeklyPrice(page: Page): Promise<number> {
  await page.goto('/admin/price-lists');
  await page.getByRole('button', { name: w.newVersion }).click();
  const weekly = page.getByRole('group', { name: new RegExp(ar.pricing.packages.weekly.name) });
  await weekly.getByLabel(ar.pricing.durations['90'], { exact: true }).fill(String(NEW_PRICE));
  await page.getByLabel(w.note, { exact: true }).fill('e2e weekly +10');
  await page.getByRole('button', { name: w.publish, exact: true }).click();
  const confirm = page.getByRole('dialog');
  await expect(confirm).toContainText(w.confirmBody);
  const published = page.waitForResponse(sent('POST', '/price-lists'));
  await confirm.getByRole('button', { name: w.publish }).click();
  const { version } = priceListVersionSchema.parse(await (await published).json());
  const title = w.tableTitle.replace('{n}', String(version));
  await expect(page.getByRole('table', { name: title })).toBeVisible();
  return version;
}

async function renewalQuote(page: Page, studentId: string): Promise<Locator> {
  await page.goto(`/admin/students/${studentId}`);
  await page.getByRole('button', { name: ar.students.renew, exact: true }).click();
  return weeklyQuote(page.getByRole('dialog', { name: ar.subscriptions.new }));
}

test.describe('versioned prices (docs/71 Part 4)', () => {
  test.skip(({ isMobile }) => isMobile, 'one shared price list: the desktop run covers it');
  test.afterEach(async ({ asRole }) => restoreFirstPrices(await asRole('admin')));

  test('v2 reaches new students; an old student renews at v1 until «تغيير الخطة»', async ({
    asRole,
  }) => {
    const teacherId = await resetAbrar();
    const old = await seedPackageStudent({
      teacherId,
      paid: true,
      guardian: 'أم ريم',
      student: uniqueName('ريم'),
    });
    await pinStudent(old.studentId, await firstVersionId());
    const fresh = uniqueName('هند');
    const family = await seedFamily('أم هند', [fresh]);
    const page = await asRole('admin');

    const version = await publishNewWeeklyPrice(page);

    await page.goto('/admin/subscriptions');
    await page.getByRole('button', { name: ar.subscriptions.new }).click();
    const dialog = page.getByRole('dialog', { name: ar.subscriptions.new });
    const phone = await guardianPhoneOf(family.guardianId);
    await dialog.getByLabel(ar.payments.mobile.chooseStudent, { exact: true }).fill(phone);
    await dialog.getByRole('button', { name: new RegExp(fresh) }).click();
    await expect(await weeklyQuote(dialog)).toContainText(shows(NEW_PRICE));

    await expect(await renewalQuote(page, old.studentId)).toContainText(shows(OLD_PRICE));

    await page.goto(`/admin/students/${old.studentId}?tab=payments`);
    const plan = page.getByRole('region', { name: w.plan.title });
    await expect(plan.getByText(w.version.replace('{n}', '1'), { exact: true })).toBeVisible();
    await plan.getByRole('button', { name: w.plan.change }).click();
    const change = page.getByRole('dialog', { name: w.plan.change });
    await expect(change).toContainText(w.plan.recorded);
    await change.getByLabel(w.plan.pick).selectOption({ index: 0 });
    const moved = page.waitForResponse(sent('PUT', `/students/${old.studentId}/price-plan`));
    await change.getByRole('button', { name: w.plan.confirm }).click();
    await moved;
    const changed = w.plan.changed.replace('{n}', String(version));
    await expect(page.getByRole('status')).toHaveText(changed);

    await expect(await renewalQuote(page, old.studentId)).toContainText(shows(NEW_PRICE));
  });
});
