import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { call, TAG, tokenOf } from '../../support/sales/assistant-api';

// PUT /me/push-tokens through the real API and PostgREST. claim_push_device has two overloads
// (migration 20261221000200) and PostgREST picks one by the named arguments it is sent: the new API
// sends all six, an API copy still on the old code sends four or five (a roll, a code rollback).

const T = `ExponentPushToken[e2e-put-${TAG}]`;
const OLD_HASH = '3'.repeat(64);
const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

interface Binding {
  fp: string | null;
  profile: string;
  session: string;
}
const binding = () =>
  withSql(async (sql) => {
    const [b] = await sql<Binding[]>`select device_fp fp, profile_id profile, session_id session
      from public.push_device_sessions where token = ${T}`;
    return b;
  });

test.describe.serial('PUT /me/push-tokens: the claim through PostgREST', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  test.afterAll(() =>
    withSql(async (sql) => {
      await sql`delete from public.push_device_sessions where token = ${T}`;
      await sql`update public.profiles set push_tokens = array_remove(push_tokens, ${T})
        where ${T} = any(push_tokens)`;
    }),
  );

  test('the API names the 6-argument claim and stores the fingerprint', async ({ request }) => {
    const token = await tokenOf(USERS.teacher.email, USERS.teacher.password);
    const put = (body: object) =>
      call<{ deviceKey: string }>(request, { token, method: 'PUT', path: '/me/push-tokens', body });
    const first = await put({ token: T });
    expect(first.status).toBe(200);
    expect((await binding())?.fp).toBeNull();
    const { deviceKey } = first.body;
    const again = await put({ token: T, deviceKey, devicePushToken: 'fcm-e2e' });
    expect(again).toEqual({ status: 200, body: { deviceKey } });
    expect((await binding())?.fp).toBe(sha256('fcm-e2e'));
  });

  test('the old 4 and 5 named arguments still reach the 5-argument claim', async () => {
    const b = await binding();
    expect(b).toBeDefined();
    const url = process.env.SUPABASE_URL ?? '';
    const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY ?? '', {
      auth: { persistSession: false },
    });
    const old = { p_token: T, p_profile: b?.profile, p_session: b?.session, p_new_hash: OLD_HASH };
    const four = await db.rpc('claim_push_device', old);
    expect(four).toMatchObject({ data: 'bound', error: null });
    const five = await db.rpc('claim_push_device', { ...old, p_presented: OLD_HASH });
    expect(five).toMatchObject({ data: 'proven', error: null });
  });
});
