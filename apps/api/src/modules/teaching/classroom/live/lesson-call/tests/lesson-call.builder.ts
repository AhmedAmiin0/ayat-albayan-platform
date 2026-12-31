import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import type { FamilyStudent } from '@/common/push/family-readers';
import type { RingRow } from '@/modules/teaching/classroom/live/lesson-call/store/ring-row.schemas';
import type {
  CallLesson,
  CallSide,
  GateFacts,
  RoomPerson,
} from '@/modules/teaching/classroom/live/lesson-call/lesson-call.types';

// Test data (not a test): a lesson 16:00–16:45 UTC, its teacher, one student with a guardian.

export const LESSON_ID = '00000000-0000-4000-8000-0000000000d1';
export const STUDENT_ID = '00000000-0000-4000-8000-0000000000c1';
export const RING_ID = '00000000-0000-4000-8000-0000000000e1';
export const TEACHER_PROFILE = 'b0000000-0000-4000-8000-000000000002';
export const GUARDIAN_PROFILE = 'c0000000-0000-4000-8000-000000000004';
export const STUDENT_PROFILE = 'c0000000-0000-4000-8000-000000000005';
/** Ten minutes into the lesson. */
export const NOW = new Date('2026-10-05T16:10:00.000Z');

export function aStudent(over: Partial<FamilyStudent> = {}): FamilyStudent {
  return {
    id: STUDENT_ID,
    name: 'سهيلة',
    tz: 'Asia/Riyadh',
    profile_id: null,
    guardian: { profile_id: GUARDIAN_PROFILE, tz: 'Africa/Cairo' },
    ...over,
  };
}

/** aLesson().trial().build(): scheduled, the room not opened yet. */
export function aLesson(over: Partial<CallLesson> = {}) {
  let lesson: CallLesson = {
    id: LESSON_ID,
    starts_at: '2026-10-05T16:00:00.000Z',
    ends_at: '2026-10-05T16:45:00.000Z',
    status: 'scheduled',
    room_opened_at: null,
    room_ended_at: null,
    teacher: { profile_id: TEACHER_PROFILE, display_name_ar: 'أبرار' },
    trial: false,
    package: null,
    meeting_mode: 'platform',
    meeting_link: null,
    ...over,
  };
  const set = (patch: Partial<CallLesson>) => {
    lesson = { ...lesson, ...patch };
    return builder;
  };
  const builder = {
    trial: () => set({ trial: true, package: 'trial' }),
    onMeet: () => set({ meeting_mode: 'static', meeting_link: 'https://meet.example/abc' }),
    ended: () => set({ room_ended_at: '2026-10-05T16:20:00.000Z' }),
    cancelled: () => set({ status: 'cancelled_by_admin' }),
    with: (patch: Partial<CallLesson>) => set(patch),
    build: () => lesson,
  };
  return builder;
}

export const toStudent = (over: Partial<CallSide> = {}): CallSide => ({
  lesson: aLesson().build(),
  student: aStudent(),
  direction: 'to_student',
  callerProfileId: TEACHER_PROFILE,
  ...over,
});

export const toTeacher = (over: Partial<CallSide> = {}): CallSide =>
  toStudent({ direction: 'to_teacher', callerProfileId: GUARDIAN_PROFILE, ...over });

export const facts = (over: Partial<GateFacts> = {}): GateFacts => ({
  enabled: true,
  now: NOW,
  joinWindow: DEFAULT_JOIN_WINDOW,
  calleeInRoom: false,
  used: 0,
  max: 2,
  academy: { meeting_link_auto: true, trial_lessons_platform: true },
  ...over,
});

export const person = (over: Partial<RoomPerson> = {}): RoomPerson => ({
  role: 'guardian',
  user_id: null,
  link: null,
  ...over,
});

/** aRing().toTeacher().build(): ringing from the teacher to the student, until 16:10:30. */
export function aRing(over: Partial<RingRow> = {}) {
  let ring: RingRow = {
    id: RING_ID,
    lesson_id: LESSON_ID,
    student_id: STUDENT_ID,
    direction: 'to_student',
    caller_profile_id: TEACHER_PROFILE,
    state: 'ringing',
    created_at: '2026-10-05T16:10:00.000Z',
    ended_at: null,
    ends_at: '2026-10-05T16:10:30.000Z',
    student: aStudent(),
    lesson: { teacher: { profile_id: TEACHER_PROFILE, display_name_ar: 'أبرار' } },
    ...over,
  };
  const set = (patch: Partial<RingRow>) => {
    ring = { ...ring, ...patch };
    return builder;
  };
  const builder = {
    toTeacher: () => set({ direction: 'to_teacher', caller_profile_id: GUARDIAN_PROFILE }),
    with: (patch: Partial<RingRow>) => set(patch),
    build: () => ring,
  };
  return builder;
}
