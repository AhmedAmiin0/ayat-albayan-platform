import type { StudentAdd } from '@ab/schedule';
import { vi } from 'vitest';
import { ROLE_ADMIN, ROLE_SALES } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import type { LessonEvents } from '@/common/infra/events/lesson-events';
import type { TeacherFit } from '@/modules/people/teachers';
import type { NotificationPolicy } from '@/modules/messaging/notification-rules';
import type { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import type { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import type { SalesBookingScope } from '@/modules/teaching/booking/sales/booking/sales-booking.ownership';
import type { ConflictChecker } from '@/modules/teaching/scheduling';
import type { TeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.service';
import type { PlaceFactsRepo } from '@/modules/teaching/booking/core/lesson-places/lesson-places.facts.repo';
import {
  LessonPlaceGuard,
  LessonPlaceReads,
} from '@/modules/teaching/booking/core/lesson-places/lesson-places.guard';
import { LessonPlacePreviews } from '@/modules/teaching/booking/core/lesson-places/lesson-places.preview';
import type { LessonPlacesRepo } from '@/modules/teaching/booking/core/lesson-places/lesson-places.repo';
import {
  LessonPlaceDeps,
  LessonPlaces,
} from '@/modules/teaching/booking/core/lesson-places/lesson-places.service';

export const LESSON = '00000000-0000-4000-8000-0000000000a1';
export const NEXT = '00000000-0000-4000-8000-0000000000a2';
export const RULE = '00000000-0000-4000-8000-0000000000b1';
export const TEACHER = '00000000-0000-4000-8000-0000000000c1';
export const FIRST = '00000000-0000-4000-8000-0000000000d1';
export const ADDED = '00000000-0000-4000-8000-0000000000d2';
const REQUEST = '00000000-0000-4000-8000-0000000000e1';
const START = '2027-02-01T14:00:00.000Z';
const END = '2027-02-01T14:45:00.000Z';

export const BODY: StudentAdd = {
  studentId: ADDED,
  scope: 'remaining',
  counted: true,
  clientRequestId: REQUEST,
  seen: {
    ...{ startsAt: START, endsAt: END, teacherId: TEACHER, ruleId: RULE },
    ...{ studentIds: [FIRST], lessons: 2 },
  },
};
export const GUARDIAN = { id: 'g2', phone_e164: '+966500090001', tz: 'Asia/Riyadh' };
export const ADMIN: AuthUser = { id: ROLE_ADMIN, email: null, role: 'admin' };
export const SALES: AuthUser = { id: ROLE_SALES, email: null, role: 'sales' };

export const LESSON_ROW = {
  ...{ id: LESSON, rule_id: RULE, teacher_id: TEACHER, starts_at: START, ends_at: END },
  meeting_link: 'https://meet.example/room',
  running: true,
  paused: false,
  owner_id: FIRST as string | null,
  package: null as string | null,
  student_ids: [FIRST],
};
const TARGETS = [
  { lesson_id: LESSON, starts_at: START, ends_at: END },
  { lesson_id: NEXT, starts_at: '2027-02-08T14:00:00Z', ends_at: '2027-02-08T14:45:00Z' },
];

/** The happy path: one weekly lesson and the next one, the second family's student is free. */
export function placesHarness() {
  const m = {
    repo: {
      lesson: vi.fn(async () => LESSON_ROW),
      targets: vi.fn(async () => TARGETS),
      students: vi.fn(async (): Promise<object[]> => []),
      change: vi.fn(async () => ({ lessons: [LESSON, NEXT], replayed: false })),
    },
    facts: {
      packageOf: vi.fn(async (): Promise<object | null> => ({
        ...{ lessons_left: 5, lessons_total: 8, starts_on: '2027-01-01' },
      })),
      tzOf: vi.fn(async () => 'Asia/Riyadh'),
      booked: vi.fn(async (): Promise<object[]> => []),
      withFiles: vi.fn(async (): Promise<string[]> => []),
    },
    booking: {
      students: vi.fn(async (): Promise<object[]> => [
        { id: ADDED, name: 'ليان', guardian: GUARDIAN },
      ]),
      teacher: vi.fn(async () => ({
        ...{ id: TEACHER, tz: 'Asia/Riyadh' },
        meeting_mode: 'link' as string | null,
      })),
    },
    scope: { of: vi.fn(async (): Promise<object | null> => null) },
    fit: { assertPair: vi.fn(async () => undefined) },
    checker: { check: vi.fn(async (): Promise<object[]> => []) },
    settings: {
      read: vi.fn(async () => ({ meeting_link_auto: false, trial_lessons_platform: true })),
    },
    policy: { isOn: vi.fn(async () => true) },
    alert: { toTeachers: vi.fn(async () => undefined) },
    events: {
      changed: vi.fn(async () => undefined),
      studentLeft: vi.fn(async () => undefined),
    },
  };
  const repo = m.repo as unknown as LessonPlacesRepo;
  const booking = m.booking as unknown as BookingRepo;
  const guard = new LessonPlaceGuard(
    new LessonPlaceReads(booking, repo),
    m.scope as unknown as SalesBookingScope,
    m.fit as unknown as TeacherFit,
    m.checker as unknown as ConflictChecker,
  );
  const policy = m.policy as unknown as NotificationPolicy;
  const deps = new LessonPlaceDeps(
    policy,
    m.alert as unknown as TeacherAlert,
    m.events as unknown as LessonEvents,
    m.settings as unknown as BookingSettings,
  );
  const facts = m.facts as unknown as PlaceFactsRepo;
  return {
    m,
    places: new LessonPlaces(repo, booking, guard, deps),
    previews: new LessonPlacePreviews(repo, facts, guard, policy),
  };
}
