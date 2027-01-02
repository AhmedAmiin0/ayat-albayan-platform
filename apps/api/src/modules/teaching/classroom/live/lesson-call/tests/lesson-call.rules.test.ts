import { describe, expect, it } from 'vitest';
import {
  calleeInRoom,
  calleeOfRing,
  calleeOfSide,
  calleeProfiles,
  callRefusal,
  isCalleeSide,
  isCallerSide,
} from '@/modules/teaching/classroom/live/lesson-call/lesson-call.rules';
import {
  aLesson,
  aRing,
  aStudent,
  facts,
  GUARDIAN_PROFILE,
  person,
  STUDENT_ID,
  STUDENT_PROFILE,
  TEACHER_PROFILE,
  toStudent,
  toTeacher,
} from './lesson-call.builder';

describe('callRefusal: the four gates on the server clock (docs/79 §2)', () => {
  it('an open lesson, nobody of the other side inside, rings left: no refusal', () => {
    expect(callRefusal(aLesson().build(), facts())).toBeNull();
  });

  it('the switch off wins over everything', () => {
    const shut = facts({ enabled: false, calleeInRoom: true, used: 2 });
    expect(callRefusal(aLesson().ended().build(), shut)).toBe('call_disabled');
  });

  it('outside the lesson window, after the end for everyone, or a closed lesson', () => {
    const early = facts({ now: new Date('2026-10-05T15:30:00Z') });
    expect(callRefusal(aLesson().build(), early)).toBe('call_window_closed');
    expect(callRefusal(aLesson().ended().build(), facts())).toBe('call_window_closed');
    expect(callRefusal(aLesson().cancelled().build(), facts({ calleeInRoom: true }))).toBe(
      'call_window_closed',
    );
  });

  it('the other side inside, then the day spent', () => {
    expect(callRefusal(aLesson().build(), facts({ calleeInRoom: true }))).toBe('already_in_room');
    expect(callRefusal(aLesson().build(), facts({ used: 2 }))).toBe('daily_limit');
    expect(callRefusal(aLesson().build(), facts({ used: 1 }))).toBeNull();
  });

  it('a lesson whose way in is not our room is never rung, whatever else holds', () => {
    expect(callRefusal(aLesson().onMeet().build(), facts())).toBe('call_disabled');
    const academy = aLesson().onMeet().with({ meeting_mode: null }).build();
    const off = { meeting_link_auto: false, trial_lessons_platform: false };
    const on = { meeting_link_auto: true, trial_lessons_platform: true };
    expect(callRefusal(academy, facts({ academy: off }))).toBe('call_disabled');
    expect(callRefusal(academy, facts({ academy: on }))).toBeNull();
  });

  it('a fixed-link teacher without a link meets in our room, so the call stays', () => {
    const linkless = aLesson().with({ meeting_mode: 'static', meeting_link: ' ' }).build();
    expect(callRefusal(linkless, facts())).toBeNull();
  });

  it('the join window setting closes the call too (Answer never lands on join_not_open_yet)', () => {
    const tight = facts({ joinWindow: { opensBeforeMin: 0, closesAfterMin: 0 } });
    const before = { ...tight, now: new Date('2026-10-05T15:55:00Z') };
    expect(callRefusal(aLesson().build(), before)).toBe('call_window_closed');
  });
});

describe('the sides in the room', () => {
  const student = aStudent({ profile_id: STUDENT_PROFILE });

  it('the student side: their own login, their guardian, or a guest link of theirs', () => {
    const ring = aRing().with({ student }).build();
    expect(isCalleeSide(calleeOfRing(ring), person({ user_id: STUDENT_PROFILE }))).toBe(true);
    expect(isCalleeSide(calleeOfRing(ring), person({ user_id: GUARDIAN_PROFILE }))).toBe(true);
    const link = { student_id: STUDENT_ID, sent_for_student_id: null };
    expect(isCalleeSide(calleeOfRing(ring), person({ link }))).toBe(true);
    const sent = { student_id: null, sent_for_student_id: STUDENT_ID };
    expect(isCalleeSide(calleeOfRing(ring), person({ link: sent }))).toBe(true);
    expect(isCalleeSide(calleeOfRing(ring), person({ user_id: 'someone-else' }))).toBe(false);
    expect(
      isCalleeSide(calleeOfRing(ring), person({ role: 'teacher', user_id: TEACHER_PROFILE })),
    ).toBe(false);
  });

  it('nobody without a login or a link is the student side, even a student without logins', () => {
    const bare = aStudent({ profile_id: null, guardian: { profile_id: null, tz: 'Asia/Riyadh' } });
    const ring = aRing().with({ student: bare }).build();
    expect(isCalleeSide(calleeOfRing(ring), person({ user_id: null }))).toBe(false);
    const orphan = aRing()
      .with({ student: aStudent({ guardian: null }) })
      .build();
    expect(isCalleeSide(calleeOfRing(orphan), person({ user_id: GUARDIAN_PROFILE }))).toBe(false);
    expect(calleeProfiles(calleeOfRing(orphan))).toEqual([]);
  });

  it('a ring without its student row answers nobody', () => {
    const ring = aRing().with({ student: null }).build();
    expect(isCalleeSide(calleeOfRing(ring), person({ user_id: GUARDIAN_PROFILE }))).toBe(false);
  });

  it('the teacher side: whoever comes in as the teacher', () => {
    const ring = aRing().toTeacher().build();
    expect(isCalleeSide(calleeOfRing(ring), person({ role: 'teacher' }))).toBe(true);
    expect(isCalleeSide(calleeOfRing(ring), person({ user_id: GUARDIAN_PROFILE }))).toBe(false);
  });

  it('the caller is the login that rang', () => {
    expect(isCallerSide(aRing().build(), person({ user_id: TEACHER_PROFILE }))).toBe(true);
    expect(isCallerSide(aRing().build(), person({ user_id: GUARDIAN_PROFILE }))).toBe(false);
    expect(isCallerSide(aRing().build(), person({ user_id: null }))).toBe(false);
  });

  it('calleeInRoom over everyone inside', () => {
    const inside = [person({ role: 'teacher', user_id: TEACHER_PROFILE })];
    expect(calleeInRoom(calleeOfSide(toStudent()), inside)).toBe(false);
    expect(calleeInRoom(calleeOfSide(toTeacher()), inside)).toBe(true);
    expect(calleeInRoom(calleeOfSide(toStudent()), [person({ user_id: GUARDIAN_PROFILE })])).toBe(
      true,
    );
    expect(calleeInRoom(calleeOfSide(toTeacher()), [])).toBe(false);
  });
});
