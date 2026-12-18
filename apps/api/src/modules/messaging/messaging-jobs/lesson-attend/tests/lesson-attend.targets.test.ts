import { describe, expect, it } from 'vitest';
import { attendTargets } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.plan';
import {
  aLesson,
  aStudent,
  GUARDIAN_PROFILE,
  LESSON_ID,
  STARTS_AT,
  TEACHER_PROFILE,
  timing,
} from './lesson-attend.builder';

const RING1 = timing('11:50:00');
const brief = (targets: ReturnType<typeof attendTargets>) =>
  targets.map((t) => [t.kind, t.subject, t.profileIds]);

describe('attendTargets', () => {
  it('ring 1, nothing answered: the teacher and each family login', () => {
    const targets = attendTargets(aLesson().build(), RING1);
    expect(brief(targets)).toEqual([
      ['lesson_attend_ring', `lesson:${LESSON_ID}:1`, [TEACHER_PROFILE]],
      ['lesson_attend_ring', `lesson:${LESSON_ID}:1`, [GUARDIAN_PROFILE]],
    ]);
    expect(targets[0]?.data).toEqual({ lessonId: LESSON_ID, startsAt: STARTS_AT });
    expect(targets[0]?.vars.student).toBe('طالب s-1');
    const family = { lessonId: LESSON_ID, startsAt: STARTS_AT, studentId: 's-1' };
    expect(targets[1]?.data).toEqual(family);
    expect(targets[0]?.vars.when).not.toBe(targets[1]?.vars.when);
  });

  it('the ask before the rings, ring 2 after ring 1', () => {
    const ask = attendTargets(aLesson().build(), timing('11:00:00'));
    expect(brief(ask)[0]).toEqual(['lesson_attend_ask', `lesson:${LESSON_ID}`, [TEACHER_PROFILE]]);
    const ring2 = attendTargets(aLesson().build(), timing('11:56:00'));
    const second = ['lesson_attend_ring', `lesson:${LESSON_ID}:2`, [TEACHER_PROFILE]];
    expect(brief(ring2)[0]).toEqual(second);
  });

  it('the start the button confirms is one ISO instant, whatever offset the row had', () => {
    const lesson = aLesson({ starts_at: '2026-12-21T12:00:00+00:00' }).build();
    const starts = attendTargets(lesson, RING1).map((t) => t.data?.startsAt);
    expect(starts).toEqual([STARTS_AT, STARTS_AT]);
  });

  it('outside every window: nothing', () => {
    expect(attendTargets(aLesson().build(), timing('10:00:00'))).toEqual([]);
    expect(attendTargets(aLesson().build(), timing('12:00:00'))).toEqual([]);
  });

  it('a teacher who confirmed or entered hears nothing; the family still does', () => {
    for (const lesson of [aLesson().teacherConfirmed().build(), aLesson().teacherEntered().build()])
      expect(brief(attendTargets(lesson, RING1)).map((b) => b[2])).toEqual([[GUARDIAN_PROFILE]]);
  });

  it('a family that confirmed or asked to move hears nothing; the teacher still does', () => {
    const answered = [aLesson().familyConfirmed(), aLesson().familyActed()].map(
      (b) => b.build(),
    );
    for (const lesson of answered)
      expect(brief(attendTargets(lesson, RING1)).map((b) => b[2])).toEqual([[TEACHER_PROFILE]]);
  });

  it('a student who entered drops only their own logins', () => {
    const guardian = (profile_id: string) => ({ profile_id, tz: 'UTC' });
    const students = [
      aStudent('s-1', { entered: true, guardian: guardian('g-a') }),
      aStudent('s-2', { guardian: guardian('g-b') }),
    ];
    const ids = brief(attendTargets(aLesson({ students }).build(), RING1)).map((b) => b[2]);
    expect(ids).toEqual([[TEACHER_PROFILE], ['g-b']]);
  });

  it('a group lesson: the teacher only', () => {
    expect(brief(attendTargets(aLesson().group().build(), RING1)).map((b) => b[2])).toEqual([
      [TEACHER_PROFILE],
    ]);
  });

  it('a lesson no longer open: nothing for anyone', () => {
    for (const status of ['cancelled_by_teacher', 'completed', 'excused', 'rescheduled'] as const)
      expect(attendTargets(aLesson({ status }).build(), RING1)).toEqual([]);
  });

  it('a lesson confirmed and the teacher in: nothing', () => {
    const lesson = aLesson().familyConfirmed().teacherEntered().build();
    expect(attendTargets(lesson, RING1)).toEqual([]);
  });

  it('no teacher or no teacher login: the family only, nothing throws', () => {
    const none = aLesson({ teacher: null }).build();
    const noLogin = aLesson({ teacher: { profile_id: null, tz: 'UTC' } }).build();
    for (const lesson of [none, noLogin])
      expect(brief(attendTargets(lesson, RING1)).map((b) => b[2])).toEqual([[GUARDIAN_PROFILE]]);
  });

  it('a student without a family login: the teacher only', () => {
    const students = [aStudent('s-1', { guardian: null })];
    expect(brief(attendTargets(aLesson({ students }).build(), RING1)).map((b) => b[2])).toEqual([
      [TEACHER_PROFILE],
    ]);
  });
});
