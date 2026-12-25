// HTTP test harness of the answers routes (test-only, *.fakes.ts): the real controllers, guards,
// services and route schemas; the repos, settings, audit, limit and provider are fakes.
import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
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
import {
  startApp,
  USERS as INBOX_USERS,
  verifierOf,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

export const CHAT = 'c0000000-0000-4000-8000-0000000000c1';
export const REQ = '5f0c2a52-8a54-4f7b-9f0e-1b2c3d4e5f60';
export const K1 = 'b0000000-0000-4000-8000-0000000000b1';
export const ANSWER = 'd0000000-0000-4000-8000-0000000000d1';

const guardian: AuthUser = {
  id: 'a0000000-0000-4000-8000-000000000005',
  email: null,
  role: 'guardian',
};
export const USERS = { ...INBOX_USERS, guardian } as const;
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

export async function answersApp(resolve: PermissionResolver = systemResolver) {
  const m = mocks();
  const mod = await Test.createTestingModule({ imports: [featureRoot(CrmAnswersModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(resolve)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verifierOf(USERS))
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
  const app = await startApp(mod);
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
