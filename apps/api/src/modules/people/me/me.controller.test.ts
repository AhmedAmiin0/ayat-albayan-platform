import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { featureRoot } from '@/common/infra/test-root';
import { MeModule } from './me.module';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { DB } from '@/common/db/db.module';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';

const USERS: Record<string, AuthUser> = {
  admin: { id: 'admin-1', email: 'a@x.com', role: 'admin', sessionId: 'sess-1' },
  teacher: { id: 'teacher-1', email: 't@x.com', role: 'teacher' },
  guardian: { id: 'guardian-1', email: 'g@x.com', role: 'guardian', sessionId: 'sess-g' },
};
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

const TOKEN = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';
const results: Record<string, FakeResult[]> = {};
const fake = fakeDb(results);
let app: NestFastifyApplication;

beforeAll(async () => {
  const mod = await Test.createTestingModule({ imports: [featureRoot(MeModule)] })
    .overrideProvider(PERMISSION_RESOLVER).useValue(systemResolver).overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(DB)
    .useValue(fake.db)
    .compile();
  app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
});
afterAll(() => app.close());

type Call = { method: 'PUT' | 'DELETE'; url: string; token?: string; body?: object };
const call = ({ method, url, token = 'admin', body }: Call) =>
  app.inject({ method, url, headers: { authorization: `Bearer ${token}` }, payload: body });

describe('/me/push-tokens HTTP (R-MOB-01)', () => {
  it('needs notifications.push (every role; families since docs/50 §5.6): no token 401', async () => {
    const body = { token: TOKEN };
    results['rpc:claim_push_device'] = [{ data: 'bound' }];
    results.profiles = [{ data: { push_tokens: [] } }, {}];
    const guardian = await call({ method: 'PUT', url: '/me/push-tokens', token: 'guardian', body });
    expect(guardian.statusCode).toBe(200);
    expect((await call({ method: 'PUT', url: '/me/push-tokens', token: 'nope', body })).statusCode).toBe(401);
  });

  it('PUT validates the Expo token format: 400 validation_failed', async () => {
    const res = await call({ method: 'PUT', url: '/me/push-tokens', body: { token: 'fcm-raw-token' } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ message: 'validation_failed' });
  });

  it('PUT stores the token on the caller’s profile: 200 with the device key to keep', async () => {
    results['rpc:claim_push_device'] = [{ data: 'bound' }];
    results['profiles'] = [{ data: { push_tokens: [] } }, {}];
    const res = await call({ method: 'PUT', url: '/me/push-tokens', body: { token: TOKEN } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ deviceKey: expect.stringMatching(/^[\w-]{43}$/) });
    expect(fake.calls).toContainEqual({ table: 'profiles', method: 'update', args: [{ push_tokens: [TOKEN] }] });
    expect(fake.calls).toContainEqual({
      table: 'rpc:claim_push_device',
      method: 'rpc',
      args: [
        {
          p_token: TOKEN,
          p_profile: 'admin-1',
          p_session: 'sess-1',
          p_new_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
          p_presented: null,
          p_fp: null,
        },
      ],
    });
  });

  it('PUT of another person’s live device is 409 push_device_in_use; a malformed device key 400', async () => {
    results['rpc:claim_push_device'] = [{ data: 'in_use' }];
    const res = await call({ method: 'PUT', url: '/me/push-tokens', body: { token: TOKEN } });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ message: 'push_device_in_use' });
    const bad = await call({ method: 'PUT', url: '/me/push-tokens', body: { token: TOKEN, deviceKey: 'short' } });
    expect(bad.statusCode).toBe(400);
  });

  it('PUT forwards the device token’s sha256 only; an empty device token is 400', async () => {
    results['rpc:claim_push_device'] = [{ data: 'bound' }];
    results.profiles = [{ data: { push_tokens: [TOKEN] } }];
    fake.calls.length = 0;
    const body = { token: TOKEN, devicePushToken: 'fcm-device-token' };
    expect((await call({ method: 'PUT', url: '/me/push-tokens', body })).statusCode).toBe(200);
    const rpc = fake.calls.find((c) => c.table === 'rpc:claim_push_device');
    expect(rpc?.args[0]).toMatchObject({ p_fp: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(JSON.stringify(rpc?.args)).not.toContain('fcm-device-token');
    const empty = { body: { token: TOKEN, devicePushToken: '' } };
    expect((await call({ method: 'PUT', url: '/me/push-tokens', ...empty })).statusCode).toBe(400);
  });

  it('PUT stores the call screen flags the phone reports (docs/79 §3)', async () => {
    results['rpc:claim_push_device'] = [{ data: 'bound' }];
    results.profiles = [{ data: { push_tokens: [TOKEN] } }];
    fake.calls.length = 0;
    const body = { token: TOKEN, callScreen: true, fullScreenOk: true };
    expect((await call({ method: 'PUT', url: '/me/push-tokens', body })).statusCode).toBe(200);
    const flags = fake.calls.find((c) => c.table === 'push_device_sessions' && c.method === 'update');
    expect(flags?.args).toEqual([{ ring_channel: false, call_screen: true, full_screen_ok: true }]);
  });

  it('PUT from a token without a session_id claim is 401 (never bound to nobody)', async () => {
    const res = await call({ method: 'PUT', url: '/me/push-tokens', token: 'teacher', body: { token: TOKEN } });
    expect(res.statusCode).toBe(401);
  });

  it('DELETE takes the URL-encoded bracketed token: 204', async () => {
    results['profiles'] = [{ data: { push_tokens: [TOKEN] } }, {}];
    fake.calls.length = 0;
    const res = await call({ method: 'DELETE', url: `/me/push-tokens/${encodeURIComponent(TOKEN)}` });
    expect(res.statusCode).toBe(204);
    expect(fake.calls).toContainEqual({ table: 'profiles', method: 'update', args: [{ push_tokens: [] }] });
  });

  it('DELETE with a malformed token is 400', async () => {
    expect((await call({ method: 'DELETE', url: '/me/push-tokens/not-a-token' })).statusCode).toBe(400);
  });
});
