import type { FamilyStudent } from '@/common/push/family-readers';
import type { AttendLesson, AttendStudent, AttendTiming } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.types';

// Test data (not a test): a lesson at 12:00 UTC, its teacher and one student with a guardian.

export const LESSON_ID = 'l-1';
export const STARTS_AT = '2026-12-21T12:00:00.000Z';
export const TEACHER_PROFILE = 'p-teacher';
export const GUARDIAN_PROFILE = 'p-guardian';

const at = (hhmmss: string) => new Date(`2026-12-21T${hhmmss}Z`);

/** lead 60, first 10, second 5 (the defaults), at the given UTC time of the lesson's day. */
export const timing = (hhmmss: string, over: Partial<AttendTiming> = {}): AttendTiming => ({
  now: at(hhmmss),
  askLeadMin: 60,
  firstMin: 10,
  secondMin: 5,
  ...over,
});

export function aStudent(id = 's-1', over: Partial<AttendStudent> = {}): AttendStudent {
  const family: FamilyStudent = {
    id,
    name: `طالب ${id}`,
    tz: 'Asia/Riyadh',
    profile_id: null,
    guardian: { profile_id: GUARDIAN_PROFILE, tz: 'Africa/Cairo' },
  };
  return { ...family, entered: false, ...over };
}

/** aLesson().teacherConfirmed().build(): open, nothing answered by default. */
export function aLesson(over: Partial<AttendLesson> = {}) {
  let lesson: AttendLesson = {
    id: LESSON_ID,
    starts_at: STARTS_AT,
    status: 'scheduled',
    group: false,
    teacher: { profile_id: TEACHER_PROFILE, tz: 'Asia/Riyadh' },
    teacher_confirmed_at: null,
    teacher_entered: false,
    family_request_pending: false,
    students: [aStudent()],
    ...over,
  };
  const set = (patch: Partial<AttendLesson>) => {
    lesson = { ...lesson, ...patch };
    return builder;
  };
  const builder = {
    teacherConfirmed: () => set({ teacher_confirmed_at: '2026-12-21T10:00:00Z' }),
    teacherEntered: () => set({ teacher_entered: true }),
    familyConfirmed: () => set({ status: 'confirmed' }),
    familyRequestPending: () => set({ family_request_pending: true }),
    group: () => set({ group: true }),
    with: (patch: Partial<AttendLesson>) => set(patch),
    build: () => lesson,
  };
  return builder;
}
