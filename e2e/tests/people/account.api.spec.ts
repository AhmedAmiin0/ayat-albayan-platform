import { accountRow, accountUser } from '../../support/account';
import { seedUser } from '../../support/core/db';
import { expect, test } from '../../support/core/fixtures';
import { API, bearer } from '../../support/core/messages';
import { dropLogins, expectSignedIn, signInAs } from '../../support/people/users-control';
import { z } from 'zod';

// PATCH /me/profile (R-ACC-02, rule 9) strips role/role_id; a body with nothing known is a 400.

const USER = accountUser('account-api');

test.describe('account API: no self role change', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));

  test.beforeAll(async () => {
    await seedUser({ ...USER, role: 'sales' });
  });

  test.afterAll(async () => {
    await dropLogins([USER.email]);
  });

  test('role and role_id in the body are ignored; the name still changes', async ({ browser }) => {
    const page = await signInAs(browser, USER);
    await expectSignedIn(page);
    const headers = await bearer(page);
    const renamed = `${USER.fullName} API`;

    const res = await page.request.patch(`${API}/me/profile`, {
      headers,
      data: { role: 'admin', role_id: null, full_name: renamed },
    });
    expect(res.status()).toBe(200);
    const body = z.object({ full_name: z.string() }).parse(await res.json());
    expect(body).toMatchObject({ full_name: renamed });
    expect(await accountRow(USER.email)).toMatchObject({ role: 'sales', full_name: renamed });

    const only = await page.request.patch(`${API}/me/profile`, { headers, data: { role: 'admin' } });
    expect(only.status()).toBe(400);
    expect((await accountRow(USER.email))?.role).toBe('sales');
    await page.context().close();
  });
});
