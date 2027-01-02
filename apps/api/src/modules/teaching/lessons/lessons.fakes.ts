// Test fixtures for the lessons tests (not shipped; excluded from the build by *.fakes.ts).
import type { Attendance } from '@ab/catalog';
import { vi } from 'vitest';
import type { ChangeSet, TimeEditChange } from '@/modules/teaching/scheduling/change-set';
import type { AuthUser } from '@/common/auth/verify-token';
import type { TokenVerifier } from '@/common/auth/auth.guard';
import type { LessonWriter } from '@/modules/teaching/scheduling/occurrences/lesson-writer';
import { STUDENT_ID, TEACHER_ID } from '@/modules/teaching/scheduling/scheduling.fakes';
import type { LessonRow } from './store/lesson-row';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { LessonStore } from './store/lesson-store';
import type { LessonsRepo } from './lessons.repo';
import { fakeFamilyMove } from '@/modules/teaching/schedule-notices/schedule-notices.fakes';

export { RULE_ID, STUDENT_ID, TEACHER_ID } from '@/modules/teaching/scheduling/scheduling.fakes';
export const LESSON_ID = '00000000-0000-4000-8000-0000000000d1';
export const GUARDIAN_ID = '00000000-0000-4000-8000-0000000000e1';
export const OTHER_TEACHER_ID = '00000000-0000-4000-8000-0000000000b2';

export const ADMIN: AuthUser = { id: 'a0000000-0000-4000-8000-000000000001', email: null, role: 'admin' };
export const TEACHER: AuthUser = { id: 'p0000000-0000-4000-8000-000000000002', email: null, role: 'teacher' };
/** A guardian's portal login (the family's own lesson actions). */
export const FAMILY_USER: AuthUser = { id: 'g0000000-0000-4000-8000-000000000003', email: null, role: 'guardian' };

/** The test app's bearer tokens. */
export const LESSON_USERS: Record<string, AuthUser> = {
  admin: ADMIN,
  teacher: TEACHER,
  unlinked: { id: 'p0000000-0000-4000-8000-000000000009', email: null, role: 'teacher' },
  guardian: FAMILY_USER,
};
export const verifyLessonUser: TokenVerifier = async (token) => {
  const user = LESSON_USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

/** Sunday 2026-10-04 17:00–17:45 Riyadh, scheduled, one student, teacher link. */
export function lessonRow(over: Partial<LessonRow> = {}): LessonRow {
  return {
    id: LESSON_ID,
    rule_id: '00000000-0000-4000-8000-0000000000a1',
    teacher_id: TEACHER_ID,
    starts_at: '2026-10-04T14:00:00+00:00',
    ends_at: '2026-10-04T14:45:00+00:00',
    status: 'scheduled',
    meeting_link: 'https://meet.jit.si/abrar',
    cancel_reason: null,
    override_reason: null,
    confirmed_at: null,
    rescheduled_from_id: null,
    conflicts: null,
    teacher: { id: TEACHER_ID, display_name_ar: 'أبرار', display_name_en: null, tz: 'Africa/Cairo' },
    lesson_students: [
      {
        student_id: STUDENT_ID,
        attendance: null,
        chargeable: true,
        student: { id: STUDENT_ID, code: 'AB-0183', name: 'سهيلة', tz: 'Asia/Riyadh' },
      },
    ],
    proposals: [],
    ...over,
  };
}

/** Both academy meeting defaults off: a teacher without a mode keeps the fixed link. */
export const ACADEMY_OFF = { meeting_link_auto: false, trial_lessons_platform: false };

export const OTHER_CHILD = '00000000-0000-4000-8000-0000000000c2';

/**
 * Two families on a lesson that ran 14:00 to 14:45Z on 2026-10-04 and still waits for the second
 * child: the report of the first was sent and says `said`.
 */
export function halfToldLesson(said: Attendance = 'absent', over: Partial<LessonRow> = {}) {
  const children = lessonRow().lesson_students.flatMap((s) => [
    { ...s, attendance: said, report: { id: 'r1', status: 'submitted' as const } },
    { ...s, student_id: OTHER_CHILD, report: { id: 'r2', status: 'draft' as const } },
  ]);
  return lessonRow({ lesson_students: children, ...over });
}

export const CONTACT = {
  id: STUDENT_ID,
  name: 'سهيلة',
  guardian: { id: GUARDIAN_ID, phone_e164: '+966501234567', tz: 'Asia/Riyadh' },
};

/**
 * A LessonStore over mocked queries / writer, as the services see it. `record` sees the audit row
 * each change set carries (apply_lesson_changes writes it in the same transaction), in the
 * AuditService shape, once that apply succeeded.
 */
export function fakeStore(row: LessonRow | null = lessonRow()) {
  const queries = {
    get: vi.fn().mockResolvedValue(row),
    openOfRule: vi.fn().mockResolvedValue([]),
    contacts: vi.fn().mockResolvedValue([CONTACT]),
    meetingLinkAuto: vi.fn().mockResolvedValue(false),
  };
  const record = vi.fn();
  const writer = {
    apply: vi.fn(async (change: ChangeSet) => {
      const a = change.audit;
      if (a) record({ actorId: change.actor, entity: a.entity, entityId: a.entity_id, action: a.action, before: a.before, after: a.after });
    }),
    retime: vi.fn(async (change: TimeEditChange) => {
      const a = change.audit;
      record({ actorId: change.actor, entity: a.entity, entityId: a.entity_id, action: a.action, before: a.before, after: a.after });
    }),
  };
  const events = new LessonEvents();
  // lesson_rescheduled unusable by default: a move's booking confirmation stays (FamilyMoveNotice).
  const family = fakeFamilyMove();
  const store = new LessonStore(queries as unknown as LessonsRepo, writer as unknown as LessonWriter, events, family.move);
  return { store, queries, writer, record, events, family: family.gate };
}

/** The change set passed to the n-th writer.apply call, without its audit row (see `record`). */
export const appliedChange = (writer: { apply: ReturnType<typeof vi.fn> }, n = 0) => {
  const change = writer.apply.mock.calls[n]?.[0] as ChangeSet | undefined;
  if (!change) return undefined;
  const rest: ChangeSet = { ...change };
  delete rest.audit;
  // Required: tests index the lists they expect without re-checking each one exists.
  return rest as Omit<Required<ChangeSet>, 'audit'>;
};
