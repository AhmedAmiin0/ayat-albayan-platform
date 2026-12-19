import { vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import type { PushTarget } from '@/common/push/push.service';
import type {
  Ring,
  RingAnswerWrite,
  RingInsert,
  RingLesson,
  RingSwitches,
  RingWithLesson,
} from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.types';
import {
  aRing,
  aRingLesson,
  aStudent,
  GUARDIAN_PROFILE,
  OTHER_STUDENT,
  RING_ID,
  STUDENT,
  STUDENT_PROFILE,
  TEACHER_ID,
  TEACHER_PROFILE,
} from './lesson-ring.builder';

// Fakes of the ring's collaborators (not a test): the repo over one lesson, the logins around it.

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
export const TEACHER = user(TEACHER_PROFILE, 'teacher');
export const OTHER_TEACHER = user('teacher-2', 'teacher');
export const GUARDIAN = user(GUARDIAN_PROFILE, 'guardian');
export const OTHER_GUARDIAN = user('guardian-2', 'guardian');
export const STUDENT_LOGIN = user(STUDENT_PROFILE, 'student');
export const ADMIN = user('admin-1', 'admin');

/** teacher-1 teaches the lesson, teacher-2 teaches another; nobody else has a teacher record. */
const TEACHERS = new Map([
  [TEACHER_PROFILE, TEACHER_ID],
  ['teacher-2', 'T9'],
]);

export const teachersFake = () => ({
  idByProfile: vi.fn((id: string) => Promise.resolve(TEACHERS.get(id) ?? null)),
});

/** guardian-1 and student-1 hold STUDENT; guardian-2's family holds OTHER_STUDENT. */
const FAMILIES = new Map([
  [GUARDIAN_PROFILE, STUDENT],
  [STUDENT_PROFILE, STUDENT],
  ['guardian-2', OTHER_STUDENT],
]);

export const scopesFake = () => ({
  student: vi.fn((u: AuthUser, studentId: string) =>
    FAMILIES.get(u.id) === studentId
      ? Promise.resolve({ id: studentId })
      : Promise.reject(notFound('student_not_found')),
  ),
});

/** The ring of RING_ID with its lesson and student, as ringById reads it. */
export const found = (ring: Ring = aRing().build()): RingWithLesson => {
  const lesson = aRingLesson().build();
  const times = { starts_at: lesson.starts_at, ends_at: lesson.ends_at, teacher: lesson.teacher };
  return { ring, lesson: times, student: aStudent() };
};

const inserted = (row: RingInsert): Ring =>
  aRing({
    lesson_id: row.lesson_id,
    student_id: row.student_id,
    direction: row.direction,
    seq: row.seq,
  }).build();

/** LessonRingRepo over one lesson: no rings yet, RING_ID the one ring known. */
export const repoFake = (lesson: RingLesson = aRingLesson().build()) => ({
  lessonForRing: vi.fn((id: string) => Promise.resolve(id === lesson.id ? lesson : null)),
  ringsOf: vi.fn((_lessonId: string) => Promise.resolve<Ring[]>([])),
  insertRing: vi.fn((row: RingInsert) => Promise.resolve(inserted(row))),
  ringById: vi.fn((id: string) =>
    Promise.resolve<RingWithLesson | null>(id === RING_ID ? found() : null),
  ),
  answerRing: vi.fn((write: RingAnswerWrite) =>
    Promise.resolve<Ring | null>(aRing().answered(write.answer).build()),
  ),
});

export const settingsFake = (over: Partial<RingSwitches> = {}) => ({
  read: vi.fn(() =>
    Promise.resolve({ lesson_ring_call_enabled: true, meeting_link_auto: false, ...over }),
  ),
});

export const pushFake = () => ({
  notifyProfiles: vi.fn((_target: PushTarget) => Promise.resolve()),
});
