// HTTP harness for the automations section (test-only, excluded from the build by *.fakes.ts):
// controllers, guards, services and route schemas; the repos, settings, push and templates mocked.
import type { Permission } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import { anAutomation } from '@ab/shared/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { THREAD_REF_SECRET } from '@/common/infra/crypto/thread-ref';
import { messagingRoot } from '@/common/infra/test-root';
import { PushService } from '@/common/push/push.service';
import { SettingsService } from '@/common/settings/settings.service';
import { FollowUpTiming } from '@/modules/messaging/follow-ups';
import { CrmAutomationsModule } from '@/modules/messaging/numbers/crm/automations';
import {
  AutomationJobRepo,
  AutomationRunsRepo,
  AutomationsRepo,
  type TestResult,
  type WriteResult,
} from '@/modules/messaging/numbers/crm/automations/store';
import { CrmContactsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { TemplatesRepo } from '@/modules/messaging/whatsapp';
import { record } from './automation-record';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
export const USERS = {
  admin: user('a0000000-0000-4000-8000-000000000001', 'admin'),
  sales: user('a0000000-0000-4000-8000-000000000002', 'sales'),
  teacher: user('a0000000-0000-4000-8000-000000000003', 'teacher'),
  assistant: user('a0000000-0000-4000-8000-000000000004', 'assistant'),
  guardian: user('a0000000-0000-4000-8000-000000000005', 'guardian'),
  student: user('a0000000-0000-4000-8000-000000000006', 'student'),
} as const;
type Token = keyof typeof USERS | 'nobody';

const verify = async (token: string): Promise<AuthUser> => {
  const found = Object.entries(USERS).find(([name]) => name === token);
  if (!found) throw new Error('bad token');
  return found[1];
};

function mocks() {
  const live = anAutomation().on().build();
  return {
    automations: {
      list: vi.fn(async () => [record()]),
      read: vi.fn(async (): Promise<ReturnType<typeof record> | null> => record()),
      starts: vi.fn(async () => new Map<string, number>()),
      create: vi.fn(async () => live.id),
      save: vi.fn(async (): Promise<WriteResult> => 'ok'),
      publish: vi.fn(async (): Promise<WriteResult> => 'ok'),
      setState: vi.fn(async (): Promise<WriteResult> => 'ok'),
      test: vi.fn(async (): Promise<TestResult> => ({ result: 'ok', run_id: live.id })),
    },
    runs: {
      page: vi.fn(async () => []),
      names: vi.fn(async () => new Map<string, string | null>()),
      openCount: vi.fn(async () => 1),
      stopForContact: vi.fn(async () => 1),
    },
    job: { offAll: vi.fn(async () => 0), sectionFlipped: vi.fn(async () => false) },
    contacts: { visible: vi.fn(async (): Promise<unknown[]> => [{ contact_id: live.id }]) },
    settings: { all: vi.fn(async () => ({ ...SETTING_DEFAULTS, crm_automations_enabled: true })) },
    templates: { sendable: vi.fn(async () => [{ key: 'offer', line: 'chat' }]) },
    timing: { on: vi.fn(async () => false) },
    audit: { record: vi.fn(async () => undefined) },
    push: { notifyAdmins: vi.fn(async () => undefined) },
  };
}
export type AutomationMocks = ReturnType<typeof mocks>;

/** The automations switch for the next requests. */
export const switchOn = (m: AutomationMocks, on: boolean): void => {
  m.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, crm_automations_enabled: on });
};

interface CallInput {
  method: 'GET' | 'POST' | 'PUT';
  url: string;
  token?: Token;
  body?: object;
}

export async function automationsApp() {
  const m = mocks();
  const keys = new Map<string, readonly Permission[]>();
  const resolve = async (u: AuthUser) => keys.get(u.id) ?? systemResolver(u);
  const overrides: [unknown, unknown][] = [
    [PERMISSION_RESOLVER, resolve],
    [TOKEN_VERIFIER, verify],
    [THREAD_REF_SECRET, 'automations-test-thread-ref-secret-01'],
    [SettingsService, m.settings],
    [AuditService, m.audit],
    [PushService, m.push],
    [AutomationsRepo, m.automations],
    [AutomationRunsRepo, m.runs],
    [AutomationJobRepo, m.job],
    [CrmContactsRepo, m.contacts],
    [TemplatesRepo, m.templates],
    [FollowUpTiming, m.timing],
  ];
  let builder = Test.createTestingModule({ imports: [messagingRoot(CrmAutomationsModule)] });
  for (const [token, value] of overrides) builder = builder.overrideProvider(token).useValue(value);
  const app = (await builder.compile()).createNestApplication<NestFastifyApplication>(
    new FastifyAdapter(),
  );
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = ({ token = 'admin', body, ...route }: CallInput) =>
    app.inject({
      ...route,
      headers: token === 'nobody' ? {} : { authorization: `Bearer ${token}` },
      ...(body === undefined ? {} : { payload: body }),
    });
  return { ...m, app, call, keys };
}
export type AutomationsApp = Awaited<ReturnType<typeof automationsApp>>;
