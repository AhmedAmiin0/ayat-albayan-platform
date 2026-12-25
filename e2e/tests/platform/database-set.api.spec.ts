import { expect, test } from '@playwright/test';
import { z } from 'zod';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { publicClient, SET, setStatus, signedIn } from '../../support/platform/database-set';

// Sign-in and the gateway of our own database set (deploy/database), as an app or a stranger
// meets them.

const keyList = z.object({ keys: z.array(z.looseObject({ kid: z.string() })) });
const decoded = (token: string, part: 0 | 1): unknown =>
  JSON.parse(Buffer.from(token.split('.')[part] ?? '', 'base64url').toString());

async function session() {
  const client = await signedIn(USERS.teacher);
  const { data } = await client.auth.getSession();
  if (!data.session) throw new Error('no session');
  return data.session;
}

test.describe('our own database set: sign-in and the gateway', () => {
  test.skip(!SET, 'needs our own database set');
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));

  test('nobody signs himself up: refused, and no login appears', async () => {
    const email = `stranger-${Date.now()}@e2e.local`;
    const { data, error } = await publicClient().auth.signUp({ email, password: 'Stranger-e2e-1' });
    expect([error?.code, data.user]).toEqual(['signup_disabled', null]);
    const rows = await withSql((sql) => sql`select 1 from auth.users where email = ${email}`);
    expect(rows).toHaveLength(0);
  });

  test('a token carries the role and our issuer, and is signed with the published key', async ({
    request,
  }) => {
    const { API_URL } = setStatus();
    const { access_token } = await session();
    expect(decoded(access_token, 1)).toMatchObject({
      user_role: 'teacher',
      iss: `${API_URL}/auth/v1`,
    });
    const list = await request.get(`${API_URL}/auth/v1/.well-known/jwks.json`);
    expect(list.status()).toBe(200);
    const { keys } = keyList.parse(await list.json());
    expect(keys.some((key) => 'd' in key || 'k' in key)).toBe(false);
    expect(decoded(access_token, 0)).toMatchObject({ alg: 'ES256', kid: keys[0]?.kid });
  });

  test('the same renewal key twice within the grace time gives a session both times', async ({
    request,
  }) => {
    const { API_URL, ANON_KEY } = setStatus();
    const { refresh_token } = await session();
    const renew = async () =>
      request.post(`${API_URL}/auth/v1/token?grant_type=refresh_token`, {
        headers: { apikey: ANON_KEY },
        data: { refresh_token },
      });
    for (const answer of [await renew(), await renew()]) {
      expect(answer.status()).toBe(200);
      expect(await answer.json()).toMatchObject({ access_token: expect.any(String) });
    }
  });

  test('rows need a key: none, an empty and an invented one are 401', async ({ request }) => {
    const { API_URL, SERVICE_ROLE_KEY } = setStatus();
    const rows = `${API_URL}/rest/v1/roles?select=key&limit=1`;
    const refused: Record<string, string>[] = [{}, { apikey: '' }, { apikey: 'invented' }];
    for (const headers of refused) {
      const answer = await request.get(rows, { headers });
      expect([answer.status(), await answer.text()]).toEqual([401, 'Unauthorized']);
    }
    const good = await request.get(rows, { headers: { apikey: SERVICE_ROLE_KEY } });
    expect(good.status()).toBe(200);
  });

  test('no way without a key opens, however the address is written', async ({ request }) => {
    const { API_URL } = setStatus();
    const answers = {
      '/auth/v1/settings': 401,
      '/realtime/v1/websocket': 401,
      '//rest/v1/roles': 401,
      '/rest%2Fv1/roles': 400,
      '/REST/v1/roles': 404,
    };
    for (const [path, status] of Object.entries(answers))
      expect((await request.get(`${API_URL}${path}`)).status(), path).toBe(status);
  });

  test('the description of the tables is for the service key alone', async ({ request }) => {
    const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = setStatus();
    const ask = async (apikey: string) =>
      (await request.get(`${API_URL}/rest/v1/`, { headers: { apikey } })).status();
    expect([await ask(ANON_KEY), await ask(SERVICE_ROLE_KEY)]).toEqual([403, 200]);
  });

  test('the admin part of live updates is shut, even for the service key', async ({ request }) => {
    const { API_URL, SERVICE_ROLE_KEY } = setStatus();
    for (const path of [
      'tenants',
      'tenants/realtime-dev',
      'openapi',
      'broadcast',
      '/tenants',
      '%74enants',
    ]) {
      const answer = await request.get(`${API_URL}/realtime/v1/api/${path}`, {
        headers: { apikey: SERVICE_ROLE_KEY, authorization: `Bearer ${SERVICE_ROLE_KEY}` },
      });
      expect(answer.status(), path).toBe(404);
    }
  });
});
