import { ar, expect, test } from '../../support/core/fixtures';
import { USERS } from '../../support/core/users';

// docs/33: CI has no Realtime, so online comes from the API's throttled last seen.

test.describe('presence: the admin staff list on /admin/users «المتصلون الآن»', () => {
  test('a teacher who just used the app shows «متصل الآن»', async ({ asRole }) => {
    const teacher = await asRole('teacher');
    await teacher.goto('/teacher');
    // Any authenticated API call marks the teacher seen.
    await expect(teacher.getByRole('main')).toBeVisible();

    const admin = await asRole('admin');
    const panel = admin.getByRole('tabpanel');
    const row = panel.getByRole('listitem').filter({ hasText: USERS.teacher.fullName });
    // The API writes last seen in batches every 15 s: reload until the teacher's write landed.
    await expect(async () => {
      await admin.goto('/admin/users?tab=online');
      await expect(row).toContainText(ar.presence.online, { timeout: 5_000 });
    }).toPass({ timeout: 60_000 });
    const tab = admin.getByRole('tab', { name: new RegExp(ar.users.tabs.online) });
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  });
});
