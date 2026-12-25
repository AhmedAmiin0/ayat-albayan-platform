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
import { z } from 'zod';
import { broadcastMocks, type BroadcastMocks } from './broadcasts.mocks';

const user = (n: number, role: AuthUser['role']): AuthUser => ({
  id: `a0000000-0000-4000-8000-00000000000${n}`,
  email: null,
  role,
});
export const USERS = {
  admin: user(1, 'admin'),
  sales: user(2, 'sales'),
  teacher: user(3, 'teacher'),
  assistant: user(4, 'assistant'),
  guardian: user(6, 'guardian'),
  student: user(8, 'student'),
  custom: user(7, 'admin'),
} as const;
type Token = keyof typeof USERS;

/** The campaigns switch for the next requests. */
export const switchOn = (m: BroadcastMocks, on: boolean): void => {
  m.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, crm_broadcasts_enabled: on });
};

const tokenSchema = z.enum([
  'admin',
  'sales',
  'teacher',
  'assistant',
  'guardian',
  'student',
  'custom',
]);

/** A test token is a user's name; anything else is refused as a bad token. */
const verify = (token: string): Promise<AuthUser> => {
  const name = tokenSchema.safeParse(token);
  return name.success ? Promise.resolve(USERS[name.data]) : Promise.reject(new Error('bad token'));
};

interface CallInput {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  token?: Token;
  body?: object;
}

/** `keys` overrides a user's permissions (a custom admin-based role). */
/** One request as Fastify injects it, signed in as `token` (admin by default). */
const injectOf = ({ token = 'admin', body, ...route }: CallInput) => ({
  ...route,
  headers: { authorization: `Bearer ${token}` },
  ...(body === undefined ? {} : { payload: body }),
});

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
  const call = (input: CallInput) => app.inject(injectOf(input));
  return { ...m, app, call, keys };
}
export type BroadcastsApp = Awaited<ReturnType<typeof broadcastsApp>>;
