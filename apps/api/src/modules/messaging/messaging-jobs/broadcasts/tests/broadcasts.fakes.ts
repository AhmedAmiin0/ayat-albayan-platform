// HTTP test harness for the campaigns (test-only): the real controllers, guards, services and
// route schemas; the repos, settings and audit are stand-ins.
import type { Permission } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { messagingRoot } from '@/common/infra/test-root';
import { SettingsService } from '@/common/settings/settings.service';
import { CrmBroadcastsModule } from '@/modules/messaging/messaging-jobs/broadcasts';
import { CrmBroadcastsJob } from '@/modules/messaging/messaging-jobs/broadcasts/job';
import {
  BroadcastRunRepo,
  CrmBroadcastReadsRepo,
  CrmBroadcastsRepo,
} from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { broadcastMocks, type BroadcastMocks } from './broadcasts.mocks';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
export const USERS = {
  admin: user('a0000000-0000-4000-8000-000000000001', 'admin'),
  sales: user('a0000000-0000-4000-8000-000000000002', 'sales'),
  teacher: user('a0000000-0000-4000-8000-000000000003', 'teacher'),
  assistant: user('a0000000-0000-4000-8000-000000000004', 'assistant'),
  guardian: user('a0000000-0000-4000-8000-000000000006', 'guardian'),
  student: user('a0000000-0000-4000-8000-000000000008', 'student'),
  custom: user('a0000000-0000-4000-8000-000000000007', 'admin'),
} as const;
type Token = keyof typeof USERS;

/** The campaigns switch for the next requests. */
export const switchOn = (m: BroadcastMocks, on: boolean): void => {
  m.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, crm_broadcasts_enabled: on });
};

const verify = async (token: string): Promise<AuthUser> => {
  const found = Object.entries(USERS).find(([name]) => name === token);
  if (!found) throw new Error('bad token');
  return found[1];
};

interface CallInput {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  token?: Token;
  body?: object;
}

/** `keys` overrides a user's permissions (a custom admin-based role). */
export async function broadcastsApp() {
  const m = broadcastMocks();
  const keys = new Map<string, readonly Permission[]>();
  const resolve = async (u: AuthUser) => keys.get(u.id) ?? systemResolver(u);
  const mod = await Test.createTestingModule({ imports: [messagingRoot(CrmBroadcastsModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(resolve)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(SettingsService)
    .useValue(m.settings)
    .overrideProvider(AuditService)
    .useValue(m.audit)
    .overrideProvider(CrmBroadcastsRepo)
    .useValue(m.broadcasts)
    .overrideProvider(CrmBroadcastReadsRepo)
    .useValue(m.reads)
    .overrideProvider(BroadcastRunRepo)
    .useValue(m.run)
    .overrideProvider(CrmBroadcastsJob)
    .useValue(m.job)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = ({ token = 'admin', body, ...route }: CallInput) =>
    app.inject({
      ...route,
      headers: { authorization: `Bearer ${token}` },
      ...(body === undefined ? {} : { payload: body }),
    });
  return { ...m, app, call, keys };
}
export type BroadcastsApp = Awaited<ReturnType<typeof broadcastsApp>>;
