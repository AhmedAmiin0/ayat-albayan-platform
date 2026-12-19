import { describe, expect, it } from 'vitest';
import {
  calleesOf,
  isCallee,
  leftOf,
  ringWindowOpen,
  statusOf,
  teacherInside,
} from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.rules';
import {
  aParticipant,
  aRing,
  aRingLesson,
  aStudent,
  GUARDIAN_PROFILE,
  NOW,
  STUDENT_PROFILE,
  TEACHER_PROFILE,
} from './lesson-ring.builder';

const at = (iso: string) => new Date(iso);

describe('ringWindowOpen', () => {
  const lesson = aRingLesson().build();

  it('opens at the start and closes at the end', () => {
    expect(ringWindowOpen(lesson, at('2026-12-20T09:59:59.999Z'))).toBe(false);
    expect(ringWindowOpen(lesson, at('2026-12-20T10:00:00.000Z'))).toBe(true);
    expect(ringWindowOpen(lesson, at('2026-12-20T10:29:59.999Z'))).toBe(true);
    expect(ringWindowOpen(lesson, at('2026-12-20T10:30:00.000Z'))).toBe(false);
  });

  it('is open for a confirmed lesson too', () => {
    expect(ringWindowOpen({ ...lesson, status: 'confirmed' }, NOW)).toBe(true);
  });

  it.each(['completed', 'cancelled_by_teacher', 'rescheduled', 'no_show'] as const)(
    'is shut once the lesson is %s',
    (status) => expect(ringWindowOpen({ ...lesson, status }, NOW)).toBe(false),
  );

  it('is shut once the room has ended', () => {
    const ended = { ...lesson, room_ended_at: '2026-12-20T10:05:00.000Z' };
    expect(ringWindowOpen(ended, NOW)).toBe(false);
  });
});

describe('statusOf', () => {
  it('rings until expires_at, then is missed', () => {
    const ring = aRing().build();
    expect(statusOf(ring, NOW)).toBe('ringing');
    expect(statusOf(ring, at('2026-12-20T10:10:19.999Z'))).toBe('ringing');
    expect(statusOf(ring, at(ring.expires_at))).toBe('missed');
  });

  it('keeps the answer, even after expires_at', () => {
    expect(statusOf(aRing().answered('joined').build(), at('2026-12-20T11:00:00Z'))).toBe('joined');
    expect(statusOf(aRing().answered('declined').build(), NOW)).toBe('declined');
  });
});

describe('leftOf', () => {
  it('counts down from two and never goes below zero', () => {
    const one = aRing().build();
    expect(leftOf([])).toBe(2);
    expect(leftOf([one])).toBe(1);
    expect(leftOf([one, aRing().second().build()])).toBe(0);
    expect(leftOf([one, one, one])).toBe(0);
  });
});

describe('teacherInside', () => {
  const teacher = { role: 'teacher', user_id: TEACHER_PROFILE };

  it('is the teacher login still in the room', () => {
    expect(teacherInside(TEACHER_PROFILE, [aParticipant(teacher)])).toBe(true);
  });

  it('is not a teacher who left, never entered, or another login', () => {
    const left = aParticipant({ ...teacher, left_at: '2026-12-20T10:05:00Z' });
    const waiting = aParticipant({ ...teacher, entered_at: null });
    const other = aParticipant({ ...teacher, user_id: 'teacher-2' });
    expect(teacherInside(TEACHER_PROFILE, [left, waiting, other])).toBe(false);
  });

  it('is never true for a teacher without a login', () => {
    expect(teacherInside(null, [aParticipant({ user_id: null })])).toBe(false);
  });
});

describe('calleesOf and isCallee', () => {
  const teacher = aRingLesson().build().teacher;
  const sides = { teacher, student: aStudent() };

  it('rings the guardian and the student login from the teacher', () => {
    expect(calleesOf('teacher_to_family', sides)).toEqual([GUARDIAN_PROFILE, STUDENT_PROFILE]);
  });

  it('rings an adult who is their own guardian once', () => {
    const self = aStudent({ profile_id: GUARDIAN_PROFILE });
    expect(calleesOf('teacher_to_family', { teacher, student: self })).toEqual([GUARDIAN_PROFILE]);
  });

  it('rings nobody in a family without a login', () => {
    const none = aStudent({ profile_id: null, guardian: null });
    expect(calleesOf('teacher_to_family', { teacher, student: none })).toEqual([]);
  });

  it('rings the teacher login from the family, and nobody when it has none', () => {
    expect(calleesOf('family_to_teacher', sides)).toEqual([TEACHER_PROFILE]);
    const unlinked = { ...sides, teacher: { name: 'محمد', profile_id: null, meeting_mode: null } };
    expect(calleesOf('family_to_teacher', unlinked)).toEqual([]);
  });

  it('lets only the rung side see or answer a ring', () => {
    const lesson = { starts_at: '', ends_at: '', teacher };
    const toFamily = { ring: aRing().build(), lesson, student: aStudent() };
    expect(isCallee(toFamily, GUARDIAN_PROFILE)).toBe(true);
    expect(isCallee(toFamily, STUDENT_PROFILE)).toBe(true);
    expect(isCallee(toFamily, TEACHER_PROFILE)).toBe(false);
    const toTeacher = { ...toFamily, ring: aRing().fromFamily().build() };
    expect(isCallee(toTeacher, TEACHER_PROFILE)).toBe(true);
    expect(isCallee(toTeacher, GUARDIAN_PROFILE)).toBe(false);
  });
});
