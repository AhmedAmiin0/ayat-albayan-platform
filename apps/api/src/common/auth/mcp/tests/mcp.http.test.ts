import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { featureRoot } from '@/common/infra/test-root';
import { PERMISSION_RESOLVER, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { MeZoneRepo } from '@/common/auth/me-zone.repo';
import { McpRepo } from './mcp.repo';
import { mcpVerifier } from './mcp-verifier';

describe('admin MCP access', () => {
  let app: NestFastifyApplication;
  let digest = '';
  let grant = true;
  const id = '66a8c60e-3f53-41fc-a154-09f488358812';
  const verify = async (key: string): Promise<AuthUser> => {
    if (key !== 'staff' && key !== 'teacher') throw new Error('invalid');
    return { id, role: key === 'staff' ? 'admin' : 'teacher', email: null };
  };
  const repo = {
    save: vi.fn(async (_id: string, hash: string) => {
      digest = hash;
    }),
    owner: async (hash: string) => (hash === digest ? id : null),
    revoke: async () => {
      digest = '';
    },
    expires: async () => null,
  };
  const path = '/auth/mcp';
  const request = (method: 'GET' | 'POST' | 'DELETE', key: string, url = path) =>
    app.inject({ method, url, headers: { authorization: 'Bearer ' + key } });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [featureRoot()] })
      .overrideProvider(McpRepo)
      .useValue(repo)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(mcpVerifier(verify, repo))
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(async () => (grant ? ['mcp.use'] : []))
      .overrideProvider(MeZoneRepo)
      .useValue({ zoneOf: async () => null, localeOf: async () => null })
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());

  it('requires both an admin account and mcp.use even for direct calls', async () => {
    for (const method of ['GET', 'POST', 'DELETE'] as const) {
      expect((await request(method, 'teacher')).statusCode).toBe(403);
      grant = false;
      expect((await request(method, 'staff')).statusCode).toBe(403);
      grant = true;
    }
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('stores only a digest, checks every use and blocks escalation and replay', async () => {
    const created = await request('POST', 'staff');
    expect(created.statusCode).toBe(201);
    expect(created.headers['cache-control']).toBe('no-store');
    const { token } = created.json<{ token: string }>();
    expect(token).toMatch(/^ab_mcp_[A-Za-z0-9_-]{43}$/);
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect((await request('GET', token, '/auth/me')).statusCode).toBe(200);
    expect((await request('POST', token)).statusCode).toBe(403);
    expect((await request('DELETE', token)).statusCode).toBe(403);
    expect((await request('GET', token)).statusCode).toBe(403);
    grant = false;
    expect((await request('GET', token, '/auth/me')).statusCode).toBe(403);
    grant = true;
    const next = (await request('POST', 'staff')).json<{ token: string }>();
    expect((await request('GET', token, '/auth/me')).statusCode).toBe(401);
    expect((await request('DELETE', 'staff')).statusCode).toBe(204);
    expect((await request('GET', next.token, '/auth/me')).statusCode).toBe(401);
  });
});
