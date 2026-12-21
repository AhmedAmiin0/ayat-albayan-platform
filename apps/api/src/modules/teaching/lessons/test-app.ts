// HTTP test harness for the lessons + scheduling controllers (test-only, excluded from the build).
// Real controllers, guards, services and LessonAccess; every DB-facing class is a mock.
import type { AuthUser } from '@/common/auth/verify-token';
import { SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { messagingRoot } from '@/common/infra/test-root';
import { LessonsModule } from './lessons.module';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import { SettingsService } from '@/common/settings/settings.service';
import { fakePhotos } from '@/common/storage/avatars/avatars.fakes';
import { StaffPhotos } from '@/common/storage/avatars/staff-photos';
import { NotificationPolicy } from '@/modules/messaging/notification-rules/policy/policy';
import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import { LessonWriter } from '@/modules/teaching/scheduling/occurrences/lesson-writer';
import { ruleRow } from '@/modules/teaching/scheduling/scheduling.fakes';
import { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import { AlertsRepo } from '@/modules/finance/subscriptions/alerts/alerts.repo';
import { StudentTrialRepo } from '@/modules/finance/subscriptions/trial/student-trial.repo';
import { UnpaidFlags } from '@/modules/finance/subscriptions/alerts/unpaid-flags.service';
import { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import { RoomInsideRepo } from './live-room/room-inside.repo';
import { AutoHeldRepo } from './auto-held/auto-held.repo';
import { LessonProposalRepo } from './proposals/lesson-proposals.repo';
import { LessonsRepo } from './lessons.repo';
import { OverviewRepo } from './overview/overview.repo';
import { ACADEMY_OFF, ADMIN, CONTACT, lessonRow, TEACHER, TEACHER_ID } from './lessons.fakes';
import { TeacherMeRepo } from './teacher-me/teacher-me.repo';
import { TeacherCancelPush } from './teacher-me/teacher-cancel.push';
import { TeacherConfirmRepo } from './teacher-me/teacher-confirm.repo';
import { TimeEditRepo } from './time-edit/time-edit.repo';
import { ScheduleNoticesRepo } from '@/modules/teaching/schedule-notices';

const USERS: Record<string, AuthUser> = {
  admin: ADMIN,
  teacher: TEACHER,
  unlinked: { id: 'p0000000-0000-4000-8000-000000000009', email: null, role: 'teacher' },
  guardian: { id: 'g0000000-0000-4000-8000-000000000003', email: null, role: 'guardian' },
};
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

type Token = keyof typeof USERS;
export type InjectArgs = { method: 'GET' | 'POST' | 'PATCH'; url: string; token?: Token; body?: object };

function mocks() {
  return {
    lessons: {
      get: vi.fn(), byIds: vi.fn(), window: vi.fn(), studentPage: vi.fn(), studentExists: vi.fn(),
      openOfRule: vi.fn(), contacts: vi.fn(), seq: vi.fn(), meetingLinkAuto: vi.fn(), academy: vi.fn(),
      reportMinutes: vi.fn(),
    },
    writer: { apply: vi.fn(), generate: vi.fn(), retime: vi.fn() },
    teachers: { idByProfile: vi.fn(), get: vi.fn(), loads: vi.fn() },
    overview: { teachers: vi.fn(), slots: vi.fn(), timeOff: vi.fn(), carryOver: vi.fn() },
    audit: { record: vi.fn() },
    settings: { all: vi.fn() },
    time: { payoutStatus: vi.fn() },
    rules: { rule: vi.fn(), activeRuleIds: vi.fn() },
    checker: { check: vi.fn() },
    me: { me: vi.fn() },
    // docs/46 C3/C4: the teacher confirmation write and the admins' cancel push.
    confirms: { confirm: vi.fn() },
    cancelPush: { notify: vi.fn() },
    unpaid: { studentIds: vi.fn() },
    photos: fakePhotos().photos,
    proposals: {
      create: vi.fn(), get: vi.fn(), decide: vi.fn(async () => true),
      release: vi.fn(), link: vi.fn(),
      pendingLessonIds: vi.fn(),
    },
    autoHeld: { openEnded: vi.fn(), packages: vi.fn(), correctable: vi.fn() },
    // ScheduleNotices' reads and queue (no DB here); a lesson read as null notifies nobody.
    notices: {
      lesson: vi.fn(), student: vi.fn(), lessons: vi.fn(), nextLesson: vi.fn(),
      approved: vi.fn(), queue: vi.fn(),
    },
  };
}

/** Boots its root with the mocks; `reset()` restores the happy-path defaults (in beforeEach). */
export async function lessonsApp() {
  const m = mocks();
  const mod = await Test.createTestingModule({ imports: [messagingRoot(LessonsModule)] })
    .overrideProvider(PERMISSION_RESOLVER).useValue(systemResolver).overrideProvider(TOKEN_VERIFIER).useValue(verify)
    .overrideProvider(LessonsRepo).useValue(m.lessons)
    .overrideProvider(LessonWriter).useValue(m.writer)
    .overrideProvider(TeachersRepo).useValue(m.teachers)
    .overrideProvider(AuditService).useValue(m.audit)
    .overrideProvider(SettingsService).useValue(m.settings)
    .overrideProvider(ScheduleRepo).useValue(m.rules)
    .overrideProvider(ConflictChecker).useValue(m.checker)
    .overrideProvider(TeacherMeRepo).useValue(m.me)
    .overrideProvider(TeacherConfirmRepo).useValue(m.confirms)
    .overrideProvider(TeacherCancelPush).useValue(m.cancelPush)
    .overrideProvider(OverviewRepo).useValue(m.overview)
    .overrideProvider(TimeEditRepo).useValue(m.time)
    .overrideProvider(LessonProposalRepo).useValue(m.proposals)
    .overrideProvider(AutoHeldRepo).useValue(m.autoHeld)
    // The rules (legacy, no rows): no DB here.
    .overrideProvider(NotificationPolicy).useValue(fakePolicy())
    // LessonEvents → SubscriptionAlerts listener; no DB here (R-SUB-02 is tested in subscriptions/).
    .overrideProvider(AlertsRepo).useValue({ studentsOfLessons: async () => [] })
    // LessonEvents → StudentTrialStatus listener (tested in subscriptions/student-trial-status.test.ts).
    .overrideProvider(StudentTrialRepo).useValue({ studentsOfTrialLessons: async () => [], lessonsOf: async () => [] })
    .overrideProvider(UnpaidFlags).useValue(m.unpaid)
    .overrideProvider(StaffPhotos).useValue(m.photos)
    .overrideProvider(RoomInsideRepo).useValue({ inside: async () => [] })
    .overrideProvider(ScheduleNoticesRepo).useValue(m.notices)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = ({ method, url, token = 'admin', body }: InjectArgs) =>
    app.inject({ method, url, headers: { authorization: `Bearer ${token}` }, payload: body });
  const reset = () => {
    vi.resetAllMocks();
    m.lessons.get.mockResolvedValue(lessonRow());
    m.lessons.byIds.mockImplementation(async (ids: string[]) => ids.map((id) => lessonRow({ id })));
    m.lessons.window.mockResolvedValue([lessonRow()]);
    m.lessons.openOfRule.mockResolvedValue([]);
    m.lessons.contacts.mockResolvedValue([CONTACT]);
    m.lessons.meetingLinkAuto.mockResolvedValue(false);
    m.lessons.academy.mockResolvedValue(ACADEMY_OFF);
    m.lessons.reportMinutes.mockResolvedValue(30);
    m.lessons.seq.mockResolvedValue(new Map());
    m.teachers.idByProfile.mockImplementation(async (id: string) => (id === TEACHER.id ? TEACHER_ID : null));
    m.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS });
    m.time.payoutStatus.mockResolvedValue(null);
    m.rules.rule.mockResolvedValue(ruleRow());
    m.checker.check.mockResolvedValue([]);
    m.proposals.decide.mockResolvedValue(true);
    m.proposals.pendingLessonIds.mockResolvedValue([]);
    m.autoHeld.correctable.mockResolvedValue(new Set());
    m.unpaid.studentIds.mockResolvedValue(new Set());
    m.teachers.loads.mockResolvedValue(new Map());
    for (const read of Object.values(m.overview)) read.mockResolvedValue([]);
    m.notices.lesson.mockResolvedValue(null);
    m.confirms.confirm.mockResolvedValue('ok');
    m.notices.approved.mockResolvedValue(true);
    m.notices.queue.mockImplementation(async (rows: readonly unknown[]) => rows.length);
  };
  return { ...m, app, call, reset };
}
