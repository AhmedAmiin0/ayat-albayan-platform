// HTTP test harness for the reports controllers (test-only, excluded from the build).
// Real controllers, guards, services and ReportAccess; every DB / storage facing class is a mock.
import { SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { messagingRoot } from '@/common/infra/test-root';
import { SignInModule } from '@/modules/people/sign-in';
import { FeedbackLinksModule } from '@/modules/teaching/feedback';
import { ReportsModule } from '@/modules/reporting/reports/reports.module';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { PushService } from '@/common/push/push.service';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';
import { StorageService } from '@/common/storage/storage.service';
import { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import { ReportAttachmentsQueries } from '@/modules/reporting/reports/files/report-attachments.queries';
import { ReportHistoryQueries } from '@/modules/reporting/reports/history/report-history.queries';
import { ReportLessonQueries } from '@/modules/reporting/reports/shared/report-lesson.queries';
import { ReportPdfQueue } from '@/modules/reporting/reports/submit/report-pdf.queue';
import { ReportsQueries } from '@/modules/reporting/reports/shared/reports.queries';
import { TeacherReportsQueries } from '@/modules/reporting/reports/teacher/teacher-reports.queries';
import { AuditService } from '@/common/audit/audit.service';
import { TEACHER_LINK_CONFIG } from '@/modules/reporting/reports/shared/teacher-link.config';
import { TeacherLinkLimit } from '@/modules/reporting/reports/teacher-link/teacher-link.limit';
import { TeacherLinkRepo } from '@/modules/reporting/reports/teacher-link/teacher-link.repo';

/** The teacher report link's secret in the harness (docs/19). */
export const LINK_SECRET = 'l'.repeat(40);
import { ADMIN, GUARDIAN, lessonRow, OTHER_TEACHER, reportRow, TEACHER, TEACHER_ID } from './reports.fakes';

const USERS: Record<string, AuthUser> = {
  admin: ADMIN,
  teacher: TEACHER,
  other: OTHER_TEACHER,
  guardian: GUARDIAN,
};
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

/** A key of USERS, or 'none': no Authorization header (the public routes). */
type Token = string;
export interface InjectArgs { method: 'GET' | 'POST' | 'PUT' | 'DELETE'; url: string; token?: Token; body?: object }

function mocks() {
  return {
    reports: {
      get: vi.fn(), byLesson: vi.fn(), lesson: vi.fn(), ensureDrafts: vi.fn(),
      alignUntouched: vi.fn(), updateDraft: vi.fn(),
      submit: vi.fn(), retryPdf: vi.fn(), requestPdf: vi.fn(),
    },
    lessons: { lessonNumbers: vi.fn(), packages: vi.fn(), memory: vi.fn() },
    history: {
      submitted: vi.fn(), lessons: vi.fn(), sequence: vi.fn(), student: vi.fn(), taught: vi.fn(),
      pending: vi.fn(),
    },
    files: { add: vi.fn(), get: vi.fn(), remove: vi.fn(), pdfName: vi.fn() },
    storage: {
      signedUpload: vi.fn(), signedDownload: vi.fn(), exists: vi.fn(), head: vi.fn(),
      remove: vi.fn(), upload: vi.fn(),
    },
    teachers: { idByProfile: vi.fn() },
    mine: { page: vi.fn(), students: vi.fn() },
    settings: fakeSettings(),
    events: { changed: vi.fn(), onChanged: vi.fn(), onScheduleChange: vi.fn() },
    pdf: { enqueue: vi.fn() },
    push: { notifyAdmins: vi.fn() },
    link: { profileOf: vi.fn(), canActivate: vi.fn(), record: vi.fn() },
  };
}

/**
 * Boots its root with the mocks; `reset()` restores the happy-path defaults (in beforeEach).
 */
export async function reportsApp() {
  const m = mocks();
  const mod = await Test.createTestingModule({
    imports: [messagingRoot(ReportsModule, SignInModule, FeedbackLinksModule)],
  })
    .overrideProvider(PERMISSION_RESOLVER).useValue(systemResolver)
    .overrideProvider(TOKEN_VERIFIER).useValue(verify)
    .overrideProvider(ReportsQueries).useValue(m.reports)
    .overrideProvider(ReportLessonQueries).useValue(m.lessons)
    .overrideProvider(ReportHistoryQueries).useValue(m.history)
    .overrideProvider(TeacherReportsQueries).useValue(m.mine)
    .overrideProvider(ReportAttachmentsQueries).useValue(m.files)
    .overrideProvider(StorageService).useValue(m.storage)
    .overrideProvider(TeachersRepo).useValue(m.teachers)
    .overrideProvider(SettingsService).useValue(m.settings)
    .overrideProvider(LessonEvents).useValue(m.events)
    .overrideProvider(ReportPdfQueue).useValue(m.pdf)
    .overrideProvider(PushService).useValue(m.push)
    .overrideProvider(TEACHER_LINK_CONFIG).useValue({ secret: LINK_SECRET })
    .overrideProvider(TeacherLinkRepo).useValue(m.link)
    .overrideGuard(TeacherLinkLimit).useValue(m.link)
    .overrideProvider(AuditService).useValue(m.link)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = ({ method, url, token = 'teacher', body }: InjectArgs) =>
    app.inject({ method, url, headers: token === 'none' ? {} : { authorization: `Bearer ${token}` }, payload: body });
  const reset = () => {
    vi.resetAllMocks();
    m.reports.get.mockResolvedValue(reportRow());
    m.reports.byLesson.mockResolvedValue([reportRow()]);
    m.reports.lesson.mockResolvedValue(lessonRow());
    m.reports.updateDraft.mockImplementation(async () => reportRow());
    m.lessons.lessonNumbers.mockResolvedValue(new Map());
    m.lessons.packages.mockResolvedValue(new Map());
    m.lessons.memory.mockResolvedValue(new Map());
    const teacherOf = new Map([[TEACHER.id, TEACHER_ID], [OTHER_TEACHER.id, 'other']]);
    m.teachers.idByProfile.mockImplementation(async (id: string) => teacherOf.get(id) ?? null);
    vi.mocked(m.settings.all).mockResolvedValue({ ...SETTING_DEFAULTS });
    m.history.submitted.mockResolvedValue([]);
    m.history.lessons.mockResolvedValue([]);
    m.history.sequence.mockResolvedValue(new Map());
    m.history.pending.mockResolvedValue([]);
    m.mine.page.mockResolvedValue({ rows: [], total: 0 });
    m.mine.students.mockResolvedValue([]);
    m.link.profileOf.mockResolvedValue(null);
    m.link.canActivate.mockResolvedValue(true);
    m.link.record.mockResolvedValue(undefined);
  };
  return { ...m, app, call, reset };
}
