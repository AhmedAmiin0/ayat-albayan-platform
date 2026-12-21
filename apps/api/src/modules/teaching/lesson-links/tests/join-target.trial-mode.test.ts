import type { AcademyMeetingSwitches } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import {
  joinTarget,
  lessonRoom,
  meetLink,
  meetTarget,
  teacherTarget,
  type JoinLesson,
} from '@/modules/teaching/lesson-links/join-target';

// A trial lesson follows settings.trial_lessons_platform, any other settings.meeting_link_auto;
// the teacher's own meeting_mode wins over both.

const T = '00000000-0000-4000-8000-0000000000b1';
const ID = '00000000-0000-4000-8000-0000000000d1';
const MEET = 'https://meet.google.com/abc-defg-hij';
const ORIGIN = 'https://app.example';
const ROOM = `${ORIGIN}/classroom/${ID}`;
const TRIAL_ON = { meeting_link_auto: false, trial_lessons_platform: true };
const TRIAL_OFF = { meeting_link_auto: true, trial_lessons_platform: false };

const lesson = (over: Partial<JoinLesson> = {}): JoinLesson => ({
  id: ID,
  teacher_id: T,
  status: 'scheduled',
  ends_at: '2026-11-06T12:30:00Z',
  meeting_link: MEET,
  meeting_mode: null,
  package: 'trial',
  ...over,
});
const ctxOf = (academy: AcademyMeetingSwitches) => ({
  teacherId: T,
  academy,
  origin: ORIGIN,
  now: new Date('2026-11-06T11:55:00Z'),
});
const trial = lesson();

describe('the teacher join of a trial lesson', () => {
  it('trial switch on, academy default off: /classroom/<id>, never the fixed link', () => {
    const ctx = ctxOf(TRIAL_ON);
    expect(joinTarget(trial, ctx)).toBe(ROOM);
    expect(meetTarget(trial, ctx)).toBe(ROOM);
    expect(teacherTarget(trial, ctx)).toEqual({ where: 'classroom', lesson_id: ID, url: null });
    expect(lessonRoom(trial, ctx)).toBe(ROOM);
    expect(meetLink(trial, TRIAL_ON)).toBeNull();
  });

  it('trial switch off, academy default on: the trial keeps its fixed link', () => {
    const ctx = ctxOf(TRIAL_OFF);
    expect(joinTarget(trial, ctx)).toBe(MEET);
    expect(meetTarget(trial, ctx)).toBe(MEET);
    expect(teacherTarget(trial, ctx)).toEqual({ where: 'external', lesson_id: ID, url: MEET });
    expect(meetLink(trial, TRIAL_OFF)).toBe(MEET);
  });

  it('a package lesson ignores the trial switch and follows meeting_link_auto', () => {
    expect(joinTarget(lesson({ package: '8' }), ctxOf(TRIAL_ON))).toBe(MEET);
    expect(joinTarget(lesson({ package: null }), ctxOf(TRIAL_ON))).toBe(MEET);
    expect(joinTarget(lesson({ package: '8' }), ctxOf(TRIAL_OFF))).toBe(ROOM);
  });

  it("the teacher's own mode wins over the trial switch", () => {
    expect(joinTarget(lesson({ meeting_mode: 'static' }), ctxOf(TRIAL_ON))).toBe(MEET);
    expect(joinTarget(lesson({ meeting_mode: 'platform' }), ctxOf(TRIAL_OFF))).toBe(ROOM);
  });
});
