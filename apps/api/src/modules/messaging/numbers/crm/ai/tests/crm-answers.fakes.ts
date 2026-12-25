// HTTP test harness of the answers routes (test-only, *.fakes.ts): the real controllers, guards,
// services and route schemas; the repos, settings, audit, limit and provider are fakes.
import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { PermissionResolver } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';
import { THREAD_REF_SECRET } from '@/common/infra/crypto/thread-ref';
import { featureRoot } from '@/common/infra/test-root';
import { SettingsService } from '@/common/settings/settings.service';
import { CrmAnswersModule } from '@/modules/messaging/numbers/crm/ai';
import { ANSWER_ADAPTERS } from '@/modules/messaging/numbers/crm/ai/answer';
import { FakeAnswerAdapter } from '@/modules/messaging/numbers/crm/ai/answer/answer.fake.adapter';
import { AnswersKey } from '@/modules/messaging/numbers/crm/ai/settings';
import {
  AnswersChatRepo,
  AnswersRepo,
  KnowledgeRepo,
} from '@/modules/messaging/numbers/crm/ai/store';
import { CrmInboxRepo } from '@/modules/messaging/numbers/crm/inbox/store';

export const CHAT = 'c0000000-0000-4000-8000-0000000000c1';
export const REQ = '5f0c2a52-8a54-4f7b-9f0e-1b2c3d4e5f60';
export const K1 = 'b0000000-0000-4000-8000-0000000000b1';
export const ANSWER = 'd0000000-0000-4000-8000-0000000000d1';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
export const USERS = {
  admin: user('a0000000-0000-4000-8000-000000000001', 'admin'),
  sales: user('a0000000-0000-4000-8000-000000000002', 'sales'),
  teacher: user('a0000000-0000-4000-8000-000000000003', 'teacher'),
  assistant: user('a0000000-0000-4000-8000-000000000004', 'assistant'),
  guardian: user('a0000000-0000-4000-8000-000000000005', 'guardian'),
} as const;
export type Token = keyof typeof USERS;

function mocks() {
  return {
    settings: {
      all: vi.fn(async (): Promise<AcademySettings> => SETTING_DEFAULTS),
      write: vi.fn(async () => undefined),
    },
    audit: { record: vi.fn() },
    limit: { takeOrThrow: vi.fn(async () => undefined) },
    inbox: { seers: vi.fn() },
    chat: { kind: vi.fn(), recent: vi.fn() },
    answers: { byRequest: vi.fn(), byId: vi.fn(), add: vi.fn(), setState: vi.fn(), use: vi.fn() },
    knowledge: {
      ...{ list: vi.fn(), find: vi.fn(), titles: vi.fn(), add: vi.fn() },
      ...{ edit: vi.fn(), remove: vi.fn(), exists: vi.fn() },
    },
    key: { read: vi.fn(() => 'invented-key'), state: vi.fn(() => 'saved') },
    provider: new FakeAnswerAdapter(),
  };
}
export type AnswersMocks = ReturnType<typeof mocks>;

/** The «ai» section on with drafts on, unless told otherwise. */
export const answersOn = (m: AnswersMocks, over: Partial<AcademySettings> = {}): void => {
  m.settings.all.mockResolvedValue({
    ...SETTING_DEFAULTS,
    crm_ai_enabled: true,
    crm_answers_mode: 'draft',
    ...over,
  });
};

const verify = async (token: string): Promise<AuthUser> => {
  const found = Object.entries(USERS).find(([name]) => name === token);
  if (!found) throw new Error('bad token');
  return found[1];
};

export async function answersApp(resolve: PermissionResolver = systemResolver) {
  const m = mocks();
  const mod = await Test.createTestingModule({ imports: [featureRoot(CrmAnswersModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(resolve)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(THREAD_REF_SECRET)
    .useValue('crm-answers-test-thread-ref-secret-01')
    .overrideProvider(SettingsService)
    .useValue(m.settings)
    .overrideProvider(AuditService)
    .useValue(m.audit)
    .overrideProvider(RateLimitRepo)
    .useValue(m.limit)
    .overrideProvider(CrmInboxRepo)
    .useValue(m.inbox)
    .overrideProvider(AnswersChatRepo)
    .useValue(m.chat)
    .overrideProvider(AnswersRepo)
    .useValue(m.answers)
    .overrideProvider(KnowledgeRepo)
    .useValue(m.knowledge)
    .overrideProvider(AnswersKey)
    .useValue(m.key)
    .overrideProvider(ANSWER_ADAPTERS)
    .useValue({ claude: m.provider })
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = (input: { method: string; url: string; token?: Token; body?: object }) =>
    app.inject({
      method: input.method as 'GET',
      url: input.url,
      headers: { authorization: `Bearer ${input.token ?? 'admin'}` },
      ...(input.body ? { payload: input.body } : {}),
    });
  return { ...m, app, call };
}
export type AnswersApp = Awaited<ReturnType<typeof answersApp>>;
