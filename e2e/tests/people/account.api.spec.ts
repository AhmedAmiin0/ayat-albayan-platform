import { mcpRoutes } from '@ab/shared';
import { accountRow, accountUser } from '../../support/account';
import { seedUser } from '../../support/core/db';
import { ar, expect, test } from '../../support/core/fixtures';
import { API, bearer } from '../../support/core/messages';
import { withSql } from '../../support/core/schedule';
import { dropLogins, expectSignedIn, signInAs } from '../../support/people/users-control';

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
    expect((await res.json()) as { full_name: string }).toMatchObject({ full_name: renamed });
    expect(await accountRow(USER.email)).toMatchObject({ role: 'sales', full_name: renamed });

    const only = await page.request.patch(`${API}/me/profile`, { headers, data: { role: 'admin' } });
    expect(only.status()).toBe(400);
    expect((await accountRow(USER.email))?.role).toBe('sales');
    await page.context().close();
  });
});

test.describe('account security: MCP', () => {
  const admin = accountUser('mcp-access');
  let adminId = '';
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'One admin session'));
  test.beforeAll(async () => {
    adminId = await seedUser({ ...admin, role: 'admin' });
  });
  test.afterAll(async () => {
    await dropLogins([admin.email]);
  });

  test('a scoped token reads students, cannot mint tokens and stops working on revoke', async ({
    browser,
  }) => {
    const page = await signInAs(browser, admin);
    await expectSignedIn(page);
    await page.goto('/account?tab=security');
    const words = ar.account.mcp;
    await page.getByRole('button', { name: words.create }).click();
    const token = await page.getByLabel(words.token, { exact: true }).inputValue();
    const headers = { authorization: 'Bearer ' + token };
    const read = () => page.request.get(API + '/students?pageSize=1', { headers });
    expect((await read()).status()).toBe(200);
    expect((await page.request.post(API + '/auth/mcp', { headers })).status()).toBe(403);
    await page.getByRole('button', { name: words.revoke }).click();
    await expect(page.getByText(words.revoked)).toBeVisible();
    expect((await read()).status()).toBe(401);
    await page.context().close();
  });

  test('a role change or an admin sign-out ends the token at once', async ({ browser, asRole }) => {
    const page = await signInAs(browser, admin);
    await expectSignedIn(page);
    const own = await bearer(page);
    const issue = async () => {
      const res = await page.request.post(API + '/auth/mcp', { headers: own });
      return { authorization: 'Bearer ' + mcpRoutes.issue.response.parse(await res.json()).token };
    };
    const read = async (headers: { authorization: string }) =>
      (await page.request.get(API + '/students?pageSize=1', { headers })).status();

    const demoted = await issue();
    expect(await read(demoted)).toBe(200);
    await withSql((sql) => sql`update public.profiles set role = 'sales' where id = ${adminId}`);
    await withSql((sql) => sql`update public.profiles set role = 'admin' where id = ${adminId}`);
    expect(await read(demoted)).toBe(401);

    const signedOut = await issue();
    expect(await read(signedOut)).toBe(200);
    const owner = await asRole('admin');
    const out = await owner.request.post(`${API}/users/${adminId}/sign-out`, {
      headers: await bearer(owner),
    });
    expect(out.status()).toBe(204);
    expect(await read(signedOut)).toBe(401);
    await owner.context().close();
    await page.context().close();
  });
});
