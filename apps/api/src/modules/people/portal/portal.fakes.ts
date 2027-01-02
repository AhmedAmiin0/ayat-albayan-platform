// Test fixtures and HTTP harness for the family portal (test-only, excluded from the build by *.fakes.ts).
import type { PortalGuardian, PortalStudent } from '@ab/shared';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { messagingRoot } from '@/common/infra/test-root';
import { StudentChannelsModule } from '@/modules/teaching/student-channels';
import { StudentRecordingsModule } from '@/modules/teaching/student-recordings';
import { PortalModule } from './portal.module';
import { bootWith } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';
import { StorageService } from '@/common/storage/storage.service';
import { PackagesService } from '@/modules/finance/subscriptions';
import { FAMILY_JOIN_SECRET } from '@/modules/teaching/classroom/classroom.config';
import { FAMILY_SECRET } from '@/modules/teaching/classroom/family-link/family-link.fakes';
import { RoomAdmission } from '@/modules/teaching/classroom/join/room-admission';
import { StudentLinkRepo } from '@/modules/teaching/classroom/student-link/student-link.repo';
import { PortalHistoryRepo } from './history/portal-history.repo';
import { ChatNumber } from './home/chat-number';
import { PortalGuardianRepo } from './home/portal-guardian.repo';
import { PortalLessonsRepo, type PortalOneLesson, type PortalRequestRow } from './lessons/portal-lessons.repo';
import { LessonReturnsRepo } from './lessons/lesson-returns.repo';
import { PortalJoinRepo } from './join/portal-join.repo';
import type { PortalJoinRow } from './join/portal-join.types';
import { PortalPackageRepo } from './package/portal-package.repo';
import { PortalReportsRepo } from './reports/portal-reports.repo';
import { attendee, familyFakes } from './portal.family.fakes';
import { PortalScopeRepo } from './scope/portal-scope.repo';
import { MeZoneRepo } from '@/common/auth/me-zone.repo';
import { RoomInsideRepo } from '@/modules/teaching/lessons';
import type { RoomLesson } from '@/modules/teaching/classroom';

export const S1 = '51000000-0000-4000-8000-000000000001';
export const S2 = '51000000-0000-4000-8000-000000000002';
/** Another family's child. */
export const S3 = '51000000-0000-4000-8000-000000000003';
export const L1 = 'e1000000-0000-4000-8000-000000000001';
export const R1 = 'f1000000-0000-4000-8000-000000000001';
export const REC = 'fa000000-0000-4000-8000-000000000001';
export const GUARDIAN: PortalGuardian = { name: 'أحمد', phone: '+966511111111' };

const kid = (id: string, name: string): PortalStudent => ({ id, code: 'AB-0201', name, tz: 'Africa/Cairo', contact_is_self: false });
const FAMILIES: Record<string, PortalStudent[]> = {
  'g-a': [kid(S1, 'سلمى'), kid(S2, 'يوسف')],
  's-1': [kid(S1, 'سلمى')],
  's-2': [{ ...kid(S2, 'يوسف'), contact_is_self: true }],
  'g-b': [kid(S3, 'مريم')],
};
const USERS: Record<string, AuthUser> = {
  guardianA: { id: 'g-a', email: null, role: 'guardian' },
  student1: { id: 's-1', email: null, role: 'student' },
  /** An adult student who is their own contact (contact_is_self). */
  adult: { id: 's-2', email: null, role: 'student' },
  guardianB: { id: 'g-b', email: null, role: 'guardian' },
  admin: { id: 'ad', email: null, role: 'admin' },
  teacher: { id: 't1', email: null, role: 'teacher' },
  sales: { id: 'sa', email: null, role: 'sales' },
  assistant: { id: 'as', email: null, role: 'assistant' },
};
export type Who = keyof typeof USERS;

/** A lesson row with the secret columns a careless select would carry. */
export const lessonRow = (over: Partial<PortalOneLesson> = {}): PortalOneLesson =>
  ({
    id: L1, starts_at: '2026-10-27T16:00:00.000Z', ends_at: '2026-10-27T16:30:00.000Z', status: 'confirmed', room_opened_at: null,
    meeting_link: 'https://meet.example.org/abc', notes: 'سر', cancel_reason: 'سر',
    teacher: { display_name_ar: 'أبرار', display_name_en: 'Abrar', meeting_mode: 'static', phone_e164: '+201001234567', email: 'x@example.org' },
    lesson_students: [{ student_id: S1 }], everybody: [attendee(S1)],
    ...over,
  }) as PortalOneLesson;

const SETTINGS = { meeting_link_auto: false, family_payment_instructions: 'تحويل' };

export async function portalApp() {
  const scope = {
    studentsOf: vi.fn(async (id: string) => FAMILIES[id] ?? []),
    testIdsOf: vi.fn(async (_ids: readonly string[]) => new Set<string>()),
  };
  const lessons = {
    readSettings: vi.fn(async () => ({
      meeting_link_auto: false,
      join_opens_before_min: 10,
      join_closes_after_min: 120,
      family_meetings_in_app: false,
    })),
    ahead: vi.fn(async () => [lessonRow()]),
    one: vi.fn(async (): Promise<PortalOneLesson | null> => lessonRow()),
    override: vi.fn(async (): Promise<string | null> => null),
    requests: vi.fn(async (): Promise<PortalRequestRow[]> => []),
  };
  const reports = {
    sent: vi.fn(async () => [{ id: R1, lesson_id: L1, sent_at: '2026-10-20T18:00:00.000Z', pdf_path: `${S1}/${L1}.pdf`, notes: 'سر', lesson: { starts_at: '2026-10-20T16:00:00.000Z', teacher: { display_name_ar: 'أبرار', display_name_en: null } } }]),
    oneSent: vi.fn(async (): Promise<{ id: string; lesson_id: string; sent_at: string; pdf_path: string } | null> => ({ id: R1, lesson_id: L1, sent_at: '2026-10-20T18:00:00.000Z', pdf_path: `${S1}/${L1}.pdf` })),
    visibleRecordings: vi.fn(async () => [{ id: REC, lesson_id: L1, file_path: `lessons/${L1}/a.mp4` }]),
    sentOf: vi.fn(async () => [{ id: R1, lesson_id: 'l-20' }]),
    sentLessons: vi.fn(async () => new Map([[L1, R1]])),
    texts: vi.fn(async () => ({ homework: ' سورة الملك ', next_plan: '' })),
  };
  const { money, packages, history, returns } = familyFakes();
  const roomLessons = () => vi.fn(async (_ids: readonly string[]): Promise<RoomLesson[]> => []);
  const join = {
    oneOfAny: vi.fn(async (): Promise<PortalJoinRow | null> => null),
    roomLessons: roomLessons(),
  };
  const classroom = {
    student: vi.fn(async () => ({ id: S1, name: 'سلمى أحمد' })),
    joinWindow: vi.fn(async () => ({ opensBeforeMin: 10, closesAfterMin: 15 })),
    lessonsAhead: vi.fn(async () => [{ id: L1, starts_at: '2026-10-27T16:00:00.000Z', ends_at: '2026-10-27T16:30:00.000Z', room_opened_at: null, teacher_name: 'أبرار' }]),
    lessonLinkId: vi.fn(async () => 'jl-1'),
  };
  const admission = {
    livekit: vi.fn(() => ({ url: 'wss://lk.example.org' })),
    admit: vi.fn(async () => ({ url: 'wss://lk.example.org', token: 'room-token', role: 'guest' })),
    roomLessons: roomLessons(),
  };
  const storage = { signedDownload: vi.fn(async (ref: { seconds?: number }) => ({ url: 'https://files.example.org/signed', expires_at: `+${ref.seconds}` })) };
  const chat = { e164: vi.fn(async (): Promise<string | null> => '+966500000000') };
  const guardian = { ownOf: vi.fn(async (): Promise<PortalGuardian | null> => GUARDIAN) };
  const builder = Test.createTestingModule({
    imports: [messagingRoot(PortalModule, StudentRecordingsModule, StudentChannelsModule)],
  })
    .overrideProvider(PortalScopeRepo).useValue(scope)
    .overrideProvider(PortalLessonsRepo).useValue(lessons)
    .overrideProvider(LessonReturnsRepo).useValue(returns)
    .overrideProvider(PortalJoinRepo).useValue(join)
    .overrideProvider(PortalReportsRepo).useValue(reports)
    .overrideProvider(PortalPackageRepo).useValue(packages)
    .overrideProvider(PackagesService).useValue(money)
    .overrideProvider(PortalHistoryRepo).useValue(history)
    .overrideProvider(StudentLinkRepo).useValue(classroom)
    .overrideProvider(RoomAdmission).useValue(admission)
    .overrideProvider(FAMILY_JOIN_SECRET).useValue(FAMILY_SECRET)
    .overrideProvider(StorageService).useValue(storage)
    .overrideProvider(ChatNumber).useValue(chat)
    .overrideProvider(PortalGuardianRepo).useValue(guardian)
    .overrideProvider(RoomInsideRepo).useValue({ inside: async () => [] })
    .overrideProvider(MeZoneRepo).useValue({ zoneOf: async () => null, localeOf: async () => 'ar' })
    .overrideProvider(SettingsService).useValue(fakeSettings(SETTINGS));
  const app = await bootWith(builder, USERS);
  const call = (method: 'GET' | 'POST', url: string, who?: Who) =>
    app.inject({ method, url, headers: who ? { authorization: `Bearer ${who}` } : {} });
  const fakes = { scope, lessons, join, reports, packages, money, history, classroom, admission };
  return { app, call, ...fakes, returns, storage, chat, guardian };
}

/** Every key at any depth of a JSON value. */
export const keysOf = (v: unknown): string[] =>
  v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keysOf(x)]) : [];
