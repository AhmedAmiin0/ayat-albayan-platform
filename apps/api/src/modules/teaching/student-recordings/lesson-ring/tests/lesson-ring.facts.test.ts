import { describe, expect, it } from 'vitest';
import { factsOf } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.rules';
import type { FactsInput } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.types';
import {
  aRing,
  aRingLesson,
  aStudent,
  GUARDIAN_PROFILE,
  NOW,
  OTHER_STUDENT,
  STUDENT,
  TEACHER_PROFILE,
} from './lesson-ring.builder';

const input = (over: Partial<FactsInput> = {}): FactsInput => ({
  direction: 'teacher_to_family',
  lesson: aRingLesson().build(),
  student: aStudent(),
  rings: [],
  switches: { lesson_ring_call_enabled: true, meeting_link_auto: false },
  now: NOW,
  ...over,
});

describe('factsOf', () => {
  it('reads a live platform lesson as ringable', () => {
    expect(factsOf(input())).toEqual({
      direction: 'teacher_to_family',
      on: true,
      windowOpen: true,
      platform: true,
      group: false,
      hasCallee: true,
      calleeInside: false,
      rings: [],
      now: NOW,
    });
  });

  it('reads the switch, the window and a lesson held on Meet', () => {
    const switches = { lesson_ring_call_enabled: false, meeting_link_auto: true };
    expect(factsOf(input({ switches })).on).toBe(false);
    expect(factsOf(input({ now: new Date('2026-12-20T10:30:00Z') })).windowOpen).toBe(false);
    expect(factsOf(input({ lesson: aRingLesson().onMeet().build() })).platform).toBe(false);
  });

  it('follows the academy switch when the teacher has no mode of their own', () => {
    const base = aRingLesson().onMeet().build();
    const lesson = { ...base, teacher: { name: 'محمد', profile_id: TEACHER_PROFILE, meeting_mode: null } };
    const auto = { lesson_ring_call_enabled: true, meeting_link_auto: true };
    expect(factsOf(input({ lesson })).platform).toBe(false);
    expect(factsOf(input({ lesson, switches: auto })).platform).toBe(true);
  });

  it('keeps only this pair of rings, by seq', () => {
    const second = aRing().second().build();
    const other = aRing({ student_id: OTHER_STUDENT }).build();
    const back = aRing().fromFamily().build();
    const first = aRing().build();
    const facts = factsOf(input({ rings: [second, other, back, first] }));
    expect(facts.rings).toEqual([first, second]);
  });

  it('sees the student inside only while they still are', () => {
    const inside = aRingLesson().inside({ user_id: GUARDIAN_PROFILE }).build();
    const left = aRingLesson().inside({ user_id: GUARDIAN_PROFILE, left_at: NOW.toISOString() });
    const link = { student_id: STUDENT, sent_for_student_id: null };
    const byLink = aRingLesson().inside({ link });
    expect(factsOf(input({ lesson: inside })).calleeInside).toBe(true);
    expect(factsOf(input({ lesson: left.build() })).calleeInside).toBe(false);
    expect(factsOf(input({ lesson: byLink.build() })).calleeInside).toBe(true);
  });

  it('sees the teacher inside on the family side, and a group lesson', () => {
    const lesson = aRingLesson().group().inside({ role: 'teacher', user_id: TEACHER_PROFILE });
    const facts = factsOf(input({ direction: 'family_to_teacher', lesson: lesson.build() }));
    expect(facts.calleeInside).toBe(true);
    expect(facts.group).toBe(true);
    expect(facts.hasCallee).toBe(true);
  });

  it('has no callee for a family without a login or a teacher without one', () => {
    const lonely = aStudent({ profile_id: null, guardian: null });
    expect(factsOf(input({ student: lonely })).hasCallee).toBe(false);
    const base = aRingLesson().build();
    const lesson = { ...base, teacher: { name: 'محمد', profile_id: null, meeting_mode: 'platform' } };
    expect(factsOf(input({ direction: 'family_to_teacher', lesson })).hasCallee).toBe(false);
  });
});
