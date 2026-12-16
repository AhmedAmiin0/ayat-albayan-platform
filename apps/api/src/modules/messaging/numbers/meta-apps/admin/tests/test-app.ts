import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import {
  PERMISSION_RESOLVER,
  systemResolver,
  TOKEN_VERIFIER,
  type TokenVerifier,
} from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { messagingRoot } from '@/common/infra/test-root';
import { MetaAppsModule } from '@/modules/messaging/numbers/meta-apps/admin';
import { MetaAppsService } from '@/modules/messaging/numbers/meta-apps/admin/meta-apps.service';
import { MetaAppsCheck } from '@/modules/messaging/numbers/meta-apps/check';

// HTTP harness of the Meta apps routes (test-only): the real controller and guards, mock services.

const USERS: Record<string, AuthUser> = {
  admin: { id: 'a0000000-0000-4000-8000-000000000001', email: null, role: 'admin' },
  teacher: { id: 'p0000000-0000-4000-8000-000000000002', email: null, role: 'teacher' },
  sales: { id: 's0000000-0000-4000-8000-000000000003', email: null, role: 'sales' },
};
const verify: TokenVerifier = async (token) => USERS[token] ?? Promise.reject(new Error('bad'));

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export async function metaAppsApp() {
  const apps = {
    list: vi.fn(async () => []),
    create: vi.fn(async () => ({})),
    update: vi.fn(async () => ({})),
    remove: vi.fn(async () => undefined),
    setSecret: vi.fn(async () => ({})),
    clearSecret: vi.fn(async () => ({})),
  };
  const checker = { check: vi.fn(async () => ({})) };
  const mod = await Test.createTestingModule({ imports: [messagingRoot(MetaAppsModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(systemResolver)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(MetaAppsService)
    .useValue(apps)
    .overrideProvider(MetaAppsCheck)
    .useValue(checker)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = (opts: { method: Method; url: string; token?: string; body?: object }) =>
    app.inject({
      method: opts.method,
      url: opts.url,
      headers: { authorization: `Bearer ${opts.token ?? 'admin'}` },
      ...(opts.body ? { payload: opts.body } : {}),
    });
  return { apps, checker, app, call };
}
