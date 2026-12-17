// HTTP test harness for the calls routes (test-only, excluded from the build): its test root
// with its guards and controllers; wa_calls in memory, the Kapso calls API and the setting faked.
// No hosted call.
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { messagingRoot } from '@/common/infra/test-root';
import { CallsModule } from './calls.module';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { TeacherThreadsRepo } from '@/modules/messaging/inbox/teacher-threads/teacher-threads.repo';
import { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';
import { ThreadMessagesRepo, ThreadReadsRepo } from '@/modules/messaging/inbox';
import { CallsSettings } from './calls.settings';
import { FakeCallsRepo, fakeApi, fakeLessons, FAMILY } from './calls.fakes';
import { CallLessonsRepo } from './store/call-lessons.repo';
import { CALLS_API } from './kapso/calls-api';
import { CallsRepo } from './store/calls.repo';

const USERS: Record<string, AuthUser> = {
  admin: { id: 'a0000000-0000-4000-8000-000000000001', email: null, role: 'admin' },
  sales: { id: 'e0000000-0000-4000-8000-000000000051', email: null, role: 'sales' },
  teacher: { id: 'e0000000-0000-4000-8000-000000000071', email: null, role: 'teacher' },
  guardian: { id: 'g9', email: null, role: 'guardian' },
  assistant: { id: 'as1', email: null, role: 'assistant' },
};
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

export async function callsApp(input: { on: boolean }) {
  const queries = new FakeCallsRepo();
  const api = fakeApi();
  const settings = { read: vi.fn(async () => ({ whatsapp_calls_enabled: input.on })) };
  const threads = { thread: vi.fn(async () => ({ guardian_id: 'g1', lead_id: null })), numberWindows: vi.fn(async () => []) };
  const teacher = {
    teacher: vi.fn(async () => ({ id: 'tch1', display_name_ar: 'معلمة', phone_e164: '+201009999999' })),
    phones: vi.fn(async () => [FAMILY]),
  };
  const mod = await Test.createTestingModule({ imports: [messagingRoot(CallsModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(systemResolver)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(CallsRepo)
    .useValue(queries)
    .overrideProvider(CALLS_API)
    .useValue(api)
    .overrideProvider(CallsSettings)
    .useValue(settings)
    .overrideProvider(ThreadsRepo)
    .useValue(threads)
    .overrideProvider(ThreadMessagesRepo)
    .useValue(threads)
    .overrideProvider(ThreadReadsRepo)
    .useValue(threads)
    .overrideProvider(TeacherThreadsRepo)
    .useValue(teacher)
    .overrideProvider(CallLessonsRepo)
    .useValue(fakeLessons())
    .overrideProvider(AuditService)
    .useValue({ record: vi.fn() })
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = (req: { method: 'GET' | 'POST'; url: string; token?: string; body?: object }) =>
    app.inject({ method: req.method, url: req.url, headers: { authorization: `Bearer ${req.token ?? 'admin'}` }, ...(req.body ? { payload: req.body } : {}) });
  return { app, call, queries, api, settings };
}
