import { describe, expect, it } from 'vitest';
import {
  calleeOfRing,
  calleeOfSide,
  calleeProfiles,
  callerName,
  lessonLabel,
} from '@/modules/teaching/classroom/live/lesson-call/lesson-call.rules';
import {
  aLesson,
  aRing,
  aStudent,
  GUARDIAN_PROFILE,
  STUDENT_PROFILE,
  TEACHER_PROFILE,
  toStudent,
  toTeacher,
} from './lesson-call.builder';

describe('who is rung and by what name', () => {
  it('a student call rings the guardian and the student’s own login, once each', () => {
    const own = { ...toStudent(), student: aStudent({ profile_id: STUDENT_PROFILE }) };
    expect(calleeProfiles(calleeOfSide(own))).toEqual([GUARDIAN_PROFILE, STUDENT_PROFILE]);
    const self = aStudent({ profile_id: GUARDIAN_PROFILE });
    expect(calleeProfiles(calleeOfSide({ ...toStudent(), student: self }))).toEqual([
      GUARDIAN_PROFILE,
    ]);
  });

  it('a teacher call rings the teacher; a lesson without a teacher login rings nobody', () => {
    expect(calleeProfiles(calleeOfSide(toTeacher()))).toEqual([TEACHER_PROFILE]);
    const none = toTeacher({ lesson: aLesson().with({ teacher: null }).build() });
    expect(calleeProfiles(calleeOfSide(none))).toEqual([]);
  });

  it('the caller’s name: the teacher for a student call, the student for a teacher call', () => {
    expect(callerName(calleeOfSide(toStudent()))).toBe('أبرار');
    expect(callerName(calleeOfSide(toTeacher()))).toBe('سهيلة');
  });

  it('a ring row names the same callee as the press that made it', () => {
    expect(calleeProfiles(calleeOfRing(aRing().build()))).toEqual([GUARDIAN_PROFILE]);
    expect(calleeProfiles(calleeOfRing(aRing().toTeacher().build()))).toEqual([TEACHER_PROFILE]);
    expect(
      calleeProfiles(calleeOfRing(aRing().with({ lesson: null }).toTeacher().build())),
    ).toEqual([]);
    expect(callerName(calleeOfRing(aRing().build()))).toBe('أبرار');
  });

  it('a callee without its row still shows a name: the academy’s', () => {
    expect(callerName(calleeOfRing(aRing().with({ lesson: null }).build()))).toBe(
      'آيات البيان · مكالمة الحلقة',
    );
    const lost = aRing().toTeacher().with({ student: null }).build();
    expect(callerName(calleeOfRing(lost))).toBe('آيات البيان · مكالمة الحلقة');
    expect(calleeProfiles(calleeOfRing(aRing().with({ student: null }).build()))).toEqual([]);
  });

  it('the chip names a trial lesson', () => {
    expect(lessonLabel(aLesson().trial().build())).toBe('تجريبية');
    expect(lessonLabel(aLesson().build())).toBe('منتظمة');
  });
});
