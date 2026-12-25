import { createClient } from '@supabase/supabase-js';
import { expect, it, vi } from 'vitest';
import { loadEnv } from '@/config/env/env';
import { scriptAccess } from './script-access';

const env = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k' };

/** Where a script's client reads, and with which key. */
async function firstRead(more: Record<string, string>) {
  const asked = vi.fn<typeof fetch>(() => Promise.resolve(Response.json([])));
  const [url, key, options] = scriptAccess(loadEnv({ ...env, ...more }));
  const db = createClient(url, key, { ...options, global: { fetch: asked } });
  await db.from('roles').select('id');
  const [[input, init] = ['http://none']] = asked.mock.calls;
  const sent = new Request(input, init);
  return { address: new URL(sent.url).origin, key: sent.headers.get('apikey') };
}

it('reads with the service key while the new one is not set', async () => {
  await expect(firstRead({})).resolves.toEqual({ address: 'https://db.test', key: 'k' });
});

it('takes the new key first, and stays at the public address', async () => {
  const more = { SUPABASE_SECRET_KEY: 'sb_secret_test', SUPABASE_ROWS_URL: 'http://db:8000' };
  const read = { address: 'https://db.test', key: 'sb_secret_test' };
  await expect(firstRead(more)).resolves.toEqual(read);
});

it('keeps no session and starts no timer: a script must end by itself', () => {
  const [, , { auth }] = scriptAccess(loadEnv(env));
  expect(auth).toEqual({ persistSession: false, autoRefreshToken: false });
});
