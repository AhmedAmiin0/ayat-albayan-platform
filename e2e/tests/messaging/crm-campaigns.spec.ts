import { ar, expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';

// docs/77-crm-campaigns-plan Task 9: with crm_broadcasts_enabled off the page answers «not found»
// and nothing of Campaigns shows; on, an admin opens a new draft on its first step. Sending is
// proved in crm-broadcast.sql.spec.ts and the api's own tests.

const C = ar.crm.campaigns;

test.describe('crm campaigns', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one run: the switch is academy-wide');
  });
  test.afterEach(async () => {
    await setSetting('crm_broadcasts_enabled', false);
  });

  test('switch off: no page and no campaign title', async ({ asRole }) => {
    await setSetting('crm_broadcasts_enabled', false);
    const admin = await asRole('admin');
    await admin.goto('/admin/campaigns');
    await expect(admin.getByText(ar.common.notFound)).toBeVisible({ timeout: 30_000 });
    await expect(admin.getByRole('button', { name: C.new })).toHaveCount(0);
  });

  test('switch on: an admin opens a new draft on the audience step', async ({ asRole }) => {
    test.setTimeout(90_000);
    await setSetting('crm_broadcasts_enabled', true);
    const admin = await asRole('admin');
    await admin.goto('/admin/campaigns');
    await admin.getByRole('button', { name: C.new }).first().click();
    await expect(admin).toHaveURL(/\/admin\/campaigns\/[0-9a-f-]{36}/, { timeout: 30_000 });
    await expect(admin.getByText(C.steps.audience).first()).toBeVisible();
    await expect(admin.getByRole('button', { name: C.actions.next })).toBeVisible();
    await admin.goto('/admin/campaigns');
    await expect(admin.getByText(C.defaultName).first()).toBeVisible({ timeout: 30_000 });
  });
});
