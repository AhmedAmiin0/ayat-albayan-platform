import type { RingAnswer } from '@ab/shared';
import type { ParticipantRow } from '@/common/rules/room-inside';
import type {
  Ring,
  RingLesson,
  RingStudent,
} from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.types';

// Test data (not a test): a platform lesson of teacher T1 with one student, live at NOW.

export const LESSON = '11111111-1111-4111-8111-111111111111';
export const STUDENT = '33333333-3333-4333-8333-333333333333';
export const OTHER_STUDENT = '44444444-4444-4444-8444-444444444444';
export const RING_ID = '55555555-5555-4555-8555-555555555555';
export const TEACHER_ID = 'T1';
export const TEACHER_PROFILE = 'teacher-1';
export const GUARDIAN_PROFILE = 'guardian-1';
export const STUDENT_PROFILE = 'student-1';
export const NOW = new Date('2026-12-20T10:10:00.000Z');

const TZ = 'Africa/Cairo';

export const aStudent = (over: Partial<RingStudent> = {}): RingStudent => ({
  id: STUDENT,
  name: 'عبد الله أحمد',
  tz: TZ,
  profile_id: STUDENT_PROFILE,
  guardian: { profile_id: GUARDIAN_PROFILE, tz: TZ },
  code: 'AB-1001',
  ...over,
});

export const aParticipant = (over: Partial<ParticipantRow> = {}): ParticipantRow => ({
  role: 'student',
  user_id: null,
  entered_at: '2026-12-20T10:01:00.000Z',
  left_at: null,
  link: null,
  ...over,
});

/** A second student whose family has no login yet. */
const SECOND = aStudent({
  id: OTHER_STUDENT,
  name: 'مريم',
  profile_id: null,
  guardian: null,
  code: 'AB-1002',
});

/** aRingLesson().group().build(): one student, the teacher on the platform, nobody inside. */
export function aRingLesson(over: Partial<RingLesson> = {}) {
  const lesson: RingLesson = {
    id: LESSON,
    starts_at: '2026-12-20T10:00:00.000Z',
    ends_at: '2026-12-20T10:30:00.000Z',
    status: 'scheduled',
    room_ended_at: null,
    meeting_link: null,
    teacher_id: TEACHER_ID,
    teacher: { profile_id: TEACHER_PROFILE, name: 'محمد علي', meeting_mode: 'platform' },
    students: [aStudent()],
    participants: [],
    ...over,
  };
  const teacher = { profile_id: TEACHER_PROFILE, name: 'محمد علي', meeting_mode: 'static' };
  return {
    group: () => aRingLesson({ ...lesson, students: [...lesson.students, SECOND] }),
    onMeet: () => aRingLesson({ ...lesson, teacher, meeting_link: 'https://meet.google.com/a' }),
    inside: (p: Partial<ParticipantRow>) =>
      aRingLesson({ ...lesson, participants: [...lesson.participants, aParticipant(p)] }),
    build: (): RingLesson => lesson,
  };
}

/** aRing().missed().build(): the teacher's first ring of STUDENT, still ringing at NOW. */
export function aRing(over: Partial<Ring> = {}) {
  const ring: Ring = {
    id: RING_ID,
    lesson_id: LESSON,
    student_id: STUDENT,
    direction: 'teacher_to_family',
    seq: 1,
    expires_at: '2026-12-20T10:10:20.000Z',
    answer: null,
    ...over,
  };
  return {
    missed: () => aRing({ ...ring, expires_at: '2026-12-20T10:09:00.000Z' }),
    answered: (answer: RingAnswer) => aRing({ ...ring, answer }),
    fromFamily: () => aRing({ ...ring, direction: 'family_to_teacher' }),
    second: () => aRing({ ...ring, seq: 2 }),
    build: (): Ring => ring,
  };
}
