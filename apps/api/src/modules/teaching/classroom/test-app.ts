// HTTP test harness for the classroom routes (test-only, excluded from the build). Real controllers,
// guards, services and token minting; the DB-facing queries, the registry and the Outbox are mocks.
import type { AuthUser } from '@/common/auth/verify-token';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { messagingRoot } from '@/common/infra/test-root';
import { ClassroomModule } from '@/modules/teaching/classroom/classroom.module';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import { Outbox } from '@/modules/messaging/inbox/send/outbox';
import { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import { TemplateRegistry } from '@/modules/messaging/whatsapp/templates/catalog/template.registry';
import { AGORA_HTTP } from './agora';
import { AssistantLessonsRepo } from './assistants/assistants.lessons';
import { AssistantsRepo } from './assistants/assistants.repo';
import { CLASSROOM_CLOUD_CONFIG, CLASSROOM_CONFIG, CLASSROOM_WEB_ORIGIN, RECORDING_CONFIG } from './classroom.config';
import { ADMIN, ASSISTANT, CONFIG, GUARDIAN, OTHER_TEACHER, queries, SALES, TEACHER, TEACHER_ID } from './classroom.fakes';
import { ClassroomRepo } from './classroom.repo';
import { meetingQueries } from './internal-meetings/internal-meetings.fakes';
import { meetingInviteMocks, overrideMeetingInvites, resetMeetingInvites } from './meetings/invites/meeting-invites.fakes';
import { InternalMeetingsRepo } from './internal-meetings/internal-meetings.repo';
import { LIVEKIT_HTTP } from './livekit/livekit-api';
import { RoomServerRepo } from './livekit/servers';
import { repoFake } from './livekit/servers/tests/room-servers.fakes';
import { registerLivekitWebhookParser } from './livekit/livekit-webhook.controller';
import { http, moderation, recordingQueries, roomPersons, S3 } from './moderation/moderation.fakes';
import { ModerationRepo } from './moderation/moderation.repo';
import { RoomPersonRepo } from './moderation/room-person.repo';
import { RecordingRepo } from './recordings/recording.repo';
import { studentLinkQueries } from './student-link/student-link.fakes';
import { StudentLinkRepo } from './student-link/student-link.repo';
import { StorageService } from '@/common/storage/storage.service';
import { AuditService } from '@/common/audit/audit.service';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';

const USERS: Record<string, AuthUser> = { admin: ADMIN, teacher: TEACHER, other: OTHER_TEACHER, assistant: ASSISTANT, sales: SALES, guardian: GUARDIAN };
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

export type Call = {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  url: string;
  token?: keyof typeof USERS | null;
  body?: object | string;
  ip?: string;
  headers?: Record<string, string>;
};

/** Boots its root with the mocks; `reset()` restores the happy-path defaults (in beforeEach). */
export async function classroomApp(config: typeof CONFIG | null = CONFIG) {
  const m = {
    queries: queries(),
    assistants: {
      allAssistants: vi.fn(), forStudent: vi.fn(), studentExists: vi.fn(), isAssistant: vi.fn(),
      assign: vi.fn(), remove: vi.fn(), studentIdsOf: vi.fn(), lessonRefs: vi.fn(),
    },
    assistantLessons: { between: vi.fn() },
    teachers: { idByProfile: vi.fn() },
    templates: { approved: vi.fn() },
    outbox: { send: vi.fn() },
    moderation: moderation(),
    persons: roomPersons(),
    recordings: recordingQueries(),
    roomServers: repoFake(),
    http: http(),
    agoraHttp: http(),
    storage: {
      signedDownloads: vi.fn(),
      writesTo: () => 'supabase',
      recordsToMinio: () => false,
      egressTarget: () => null,
    },
    studentLinks: studentLinkQueries(),
    audit: { record: vi.fn() },
    meetings: meetingQueries(),
    invites: meetingInviteMocks(),
  };
  const builder = Test.createTestingModule({ imports: [messagingRoot(ClassroomModule)] })
    .overrideProvider(PERMISSION_RESOLVER).useValue(systemResolver).overrideProvider(TOKEN_VERIFIER).useValue(verify)
    .overrideProvider(ClassroomRepo).useValue(m.queries)
    .overrideProvider(AssistantsRepo).useValue(m.assistants)
    .overrideProvider(AssistantLessonsRepo).useValue(m.assistantLessons)
    .overrideProvider(TeachersRepo).useValue(m.teachers)
    .overrideProvider(TemplateRegistry).useValue(m.templates)
    .overrideProvider(Outbox).useValue(m.outbox)
    .overrideProvider(CLASSROOM_CONFIG).useValue(config)
    .overrideProvider(CLASSROOM_CLOUD_CONFIG).useValue(null)
    .overrideProvider(CLASSROOM_WEB_ORIGIN).useValue('https://app.example.test')
    .overrideProvider(ModerationRepo).useValue(m.moderation)
    .overrideProvider(RoomPersonRepo).useValue(m.persons)
    .overrideProvider(RecordingRepo).useValue(m.recordings)
    .overrideProvider(RoomServerRepo).useValue(m.roomServers)
    .overrideProvider(LIVEKIT_HTTP).useValue((...a: Parameters<typeof m.http>) => m.http(...a))
    .overrideProvider(AGORA_HTTP).useValue((...a: Parameters<typeof m.http>) => m.agoraHttp(...a))
    .overrideProvider(RECORDING_CONFIG).useValue(S3)
    .overrideProvider(StorageService).useValue(m.storage)
    .overrideProvider(StudentLinkRepo).useValue(m.studentLinks)
    .overrideProvider(AuditService).useValue(m.audit)
    .overrideProvider(InternalMeetingsRepo).useValue(m.meetings)
    .overrideProvider(SettingsService).useValue(fakeSettings());
  const mod = await overrideMeetingInvites(builder, m.invites).compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { rawBody: true });
  registerLivekitWebhookParser(app);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = ({ method, url, token = 'admin', body, ip, headers = {} }: Call) =>
    app.inject({
      method,
      url,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
      payload: body,
      ...(ip ? { remoteAddress: ip } : {}),
    });
  const reset = () => {
    vi.resetAllMocks();
    Object.assign(m.queries, queries());
    Object.assign(m.moderation, moderation());
    Object.assign(m.persons, roomPersons());
    Object.assign(m.recordings, recordingQueries());
    Object.assign(m.roomServers, repoFake());
    Object.assign(m.studentLinks, studentLinkQueries());
    Object.assign(m.meetings, meetingQueries());
    resetMeetingInvites(m.invites);
    m.http.mockImplementation(http({ body: { egress_id: 'EG_new' } }));
    m.storage.signedDownloads.mockImplementation(async (i: { paths: readonly string[] }) =>
      new Map(i.paths.map((p) => [p, 'https://signed.example.test/r.mp4'])),
    );
    m.teachers.idByProfile.mockImplementation(async (id: string) => (id === TEACHER.id ? TEACHER_ID : id === OTHER_TEACHER.id ? 'other' : null));
    m.templates.approved.mockResolvedValue({ key: 'lesson_join_link', status: 'approved' });
    m.outbox.send.mockResolvedValue({ view: { status: 'queued' }, replayed: false });
    m.assistants.allAssistants.mockResolvedValue([{ profile_id: ASSISTANT.id, full_name: 'نور' }]);
    m.assistants.forStudent.mockResolvedValue([]);
    m.assistants.studentExists.mockResolvedValue(true);
    m.assistants.isAssistant.mockResolvedValue(true);
    m.assistants.studentIdsOf.mockResolvedValue([]);
    m.assistants.lessonRefs.mockResolvedValue([]);
    m.assistantLessons.between.mockResolvedValue([]);
  };
  return { ...m, app, call, reset };
}
