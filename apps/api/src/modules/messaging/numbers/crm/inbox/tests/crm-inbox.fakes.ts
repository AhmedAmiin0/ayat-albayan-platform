// HTTP test harness for the gated inbox (test-only, excluded from the build by *.fakes.ts): the
// real controllers, guards, services and route schemas; the repos, settings and audit are mocks.
import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
import type { Type } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test, type TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { PermissionResolver } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { THREAD_REF_SECRET } from '@/common/infra/crypto/thread-ref';
import { messagingRoot } from '@/common/infra/test-root';
import { SettingsService } from '@/common/settings/settings.service';
import { PushService } from '@/common/push/push.service';
import { OwnNumbers } from '@/modules/messaging/numbers';
import { CrmInboxModule } from '@/modules/messaging/numbers/crm/inbox';
import {
  CrmInboxJobsRepo,
  CrmInboxMarksRepo,
  CrmInboxRepo,
  CrmInboxStateRepo,
  CrmNotesRepo,
} from '@/modules/messaging/numbers/crm/inbox/store';

export const ID = 'c0000000-0000-4000-8000-0000000000c1';
export const PHONE = '+966501234567';
const REF_SECRET = 'crm-inbox-test-thread-ref-secret-0123';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
export const USERS = {
  admin: user('a0000000-0000-4000-8000-000000000001', 'admin'),
  sales: user('a0000000-0000-4000-8000-000000000002', 'sales'),
  teacher: user('a0000000-0000-4000-8000-000000000003', 'teacher'),
  assistant: user('a0000000-0000-4000-8000-000000000004', 'assistant'),
} as const;
export type Token = keyof typeof USERS;

function crmMocks() {
  return {
    inbox: {
      ...{ page: vi.fn(), team: vi.fn(), queue: vi.fn(), seers: vi.fn() },
      ...{ phoneOf: vi.fn(), names: vi.fn(), chats: vi.fn(), staff: vi.fn() },
    },
    state: {
      ...{ conversation: vi.fn(), viewers: vi.fn(), leadOwner: vi.fn(), idOf: vi.fn() },
      ...{ take: vi.fn(), assign: vi.fn(), setStatus: vi.fn() },
    },
    marks: { read: vi.fn(), viewing: vi.fn(), availability: vi.fn() },
    notes: { list: vi.fn(), note: vi.fn(), add: vi.fn() },
    jobs: { wake: vi.fn(), turns: vi.fn(), unassigned: vi.fn(), claimMany: vi.fn() },
    audit: { record: vi.fn() },
    push: { notifyProfiles: vi.fn() },
    settings: { all: vi.fn(async (): Promise<AcademySettings> => SETTING_DEFAULTS) },
  };
}
type CrmMocks = ReturnType<typeof crmMocks>;

/** The inbox section on (or off) for the next requests. */
export const inboxOn = (m: CrmMocks, on = true): void => {
  m.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, crm_inbox_enabled: on });
};

/** Every repo read answering «nothing», the caller seeing the chat. */
export function seesEverything(m: CrmMocks): void {
  m.inbox.seers.mockImplementation(async (i: { profiles: string[] }) => new Set(i.profiles));
  m.inbox.names.mockResolvedValue(new Map());
  m.inbox.chats.mockResolvedValue(new Map());
  m.inbox.page.mockResolvedValue([]);
  m.state.conversation.mockResolvedValue({
    id: ID,
    channel: 'whatsapp',
    external_id: PHONE,
    status: 'open',
    assignee_id: null,
    snoozed_until: null,
  });
  m.state.idOf.mockResolvedValue(ID);
  m.state.viewers.mockResolvedValue([]);
  m.state.leadOwner.mockResolvedValue(null);
  m.notes.list.mockResolvedValue([]);
}

/** A token verifier where the token is the user's name in `users`. */
export const verifierOf =
  (users: Readonly<Record<string, AuthUser>>) =>
  async (token: string): Promise<AuthUser> => {
    const found = Object.entries(users).find(([name]) => name === token);
    if (!found) throw new Error('bad token');
    return found[1];
  };
const verify = verifierOf(USERS);

/** A compiled test module as a ready Fastify app. */
export async function startApp(mod: TestingModule): Promise<NestFastifyApplication> {
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}

/** `beside`: modules the app runs next to the inbox (the thread refs' interceptor). */
export async function crmInboxApp(
  resolve: PermissionResolver = systemResolver,
  beside: readonly Type[] = [],
) {
  const m = crmMocks();
  const imports = [messagingRoot(CrmInboxModule, ...beside)];
  const mod = await Test.createTestingModule({ imports })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(resolve)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(THREAD_REF_SECRET)
    .useValue(REF_SECRET)
    .overrideProvider(SettingsService)
    .useValue(m.settings)
    .overrideProvider(AuditService)
    .useValue(m.audit)
    .overrideProvider(PushService)
    .useValue(m.push)
    .overrideProvider(CrmInboxRepo)
    .useValue(m.inbox)
    .overrideProvider(CrmInboxStateRepo)
    .useValue(m.state)
    .overrideProvider(CrmInboxMarksRepo)
    .useValue(m.marks)
    .overrideProvider(CrmNotesRepo)
    .useValue(m.notes)
    .overrideProvider(CrmInboxJobsRepo)
    .useValue(m.jobs)
    .compile();
  const app = await startApp(mod);
  vi.spyOn(app.get(OwnNumbers), 'phones').mockResolvedValue(new Set());
  const call = (input: {
    method: 'GET' | 'POST' | 'PUT';
    url: string;
    token?: Token;
    body?: object;
  }) =>
    app.inject({
      method: input.method,
      url: input.url,
      headers: { authorization: `Bearer ${input.token ?? 'admin'}` },
      ...(input.body ? { payload: input.body } : {}),
    });
  return { ...m, app, call };
}
export type CrmInboxApp = Awaited<ReturnType<typeof crmInboxApp>>;
