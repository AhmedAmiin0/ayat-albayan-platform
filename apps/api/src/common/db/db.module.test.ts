import { Test } from '@nestjs/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { DB, DbModule, type Db } from './db.module';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** Where one read of the app's own client goes, and with which key. */
async function firstRead(): Promise<{ address: string; key: string | null }> {
  const asked = vi.fn((input: string | URL | Request, init?: RequestInit) => {
    void [input, init];
    return Promise.resolve(new Response('[]', { status: 200 }));
  });
  vi.stubGlobal('fetch', asked);
  const app = await Test.createTestingModule({ imports: [DbModule] }).compile();
  await app.get<Db>(DB).from('roles').select('id');
  const [[input, init] = ['http://none']] = asked.mock.calls;
  const sent = new Request(input, init);
  return { address: new URL(sent.url).origin, key: sent.headers.get('apikey') };
}

it('reads with the service key at SUPABASE_URL while nothing new is set', async () => {
  vi.stubEnv('SUPABASE_URL', 'https://db.test');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'k');
  await expect(firstRead()).resolves.toEqual({ address: 'https://db.test', key: 'k' });
});

it('reads with the new key at the address for rows once both are set', async () => {
  vi.stubEnv('SUPABASE_ROWS_URL', 'http://db:8000');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_test');
  const read = { address: 'http://db:8000', key: 'sb_secret_test' };
  await expect(firstRead()).resolves.toEqual(read);
});
